/// <reference path="../../types/index.d.ts" />

import fs from 'node:fs';
import path from 'node:path';
import { collectSourceFiles } from './check-naming.js';
import { REGEXP_BODY_REGEXP, isRegexpPosition } from './source-literals.js';

/**
 * Правила §«Шаблонные литералы разметки» `agents/code-style.md`, которые не ловит Biome: маркер
 * читают только шаблонные литералы, а разметка в шаблоне обязана быть помечена языком.
 */
const ALL_LANG_MARKER_RULES = ['marker-template', 'markup-marker'];

const DEFAULT_LANG_MARKER_RULES = ['marker-template', 'markup-marker'];

/**
 * Собственно маркер: комментарий из одного слова языка, без пояснений вокруг. Набор слов задан
 * конвенцией — незнакомый `/* yaml *\/` остаётся обычным комментарием, правило не изобретает теги.
 */
const MARKER_COMMENT_REGEXP = /^\/\*\s*(?:css|html|js|sql|xml)\s*\*\/$/u;

/** Начало содержимого: `<a`, `</a`, `<!doctype` — разметкой считается то, что начинается с тега. */
const MARKUP_HEAD_REGEXP = /^\s*</u;

/** Тело, где тега нет вовсе (`<3`, `a < b`), разметкой не считается. */
const MARKUP_TAG_REGEXP = /<[a-zA-Z!/][^<>\n]*>/u;

/** Пробел и перевод строки между маркером и литералом допустимы, любой другой символ — нет. */
const NON_SPACE_REGEXP = /\S/u;

/** Вызов, чей первый аргумент — источник паттерна: `<loc>` в нём шаблон поиска, а не литерал. */
const PATTERN_CALL_REGEXP = /(?:^|[^$\w.])(?:new\s+)?RegExp\s*\($/u;

/** Ширина окна перед открывающим обратным штрихом, по которому решается, это аргумент `RegExp`. */
const PATTERN_LOOKBEHIND_LENGTH = 24;

/** Длина начала содержимого в отчёте: по ней находку читают, не открывая файл. */
const PREVIEW_LENGTH = 36;

/** Ширина окна перед `/`, по которому решается, литерал это или деление. */
const REGEXP_LOOKBEHIND_LENGTH = 40;

/**
 * Правила одного файла: каждое смотрит на свою половину связи «маркер ↔ литерал», поэтому
 * нарушение второй половины не отменяет находку первой.
 *
 * @param {{ filePath: string, rules?: readonly string[], source: string }} params
 * @returns {LangMarkerViolation[]}
 */
function checkFileMarkers({ filePath, rules = DEFAULT_LANG_MARKER_RULES, source }) {
	const blocks = scanSourceBlocks(source);
	/** @type {LangMarkerViolation[]} */
	const violations = [];

	if (rules.includes('marker-template')) {
		violations.push(...collectMarkerViolations(blocks, filePath, source));
	}

	if (rules.includes('markup-marker')) {
		violations.push(...collectMarkupViolations(blocks, filePath, source));
	}

	return violations;
}

/**
 * Нарушения конвенции о маркерах языка в дереве. Неизвестный идентификатор правила бросает
 * `RangeError`: опечатка в `rules` иначе выглядела бы зелёным прогоном.
 *
 * @param {string} [root=process.cwd()] @param {LangMarkerOptions} [options]
 * @returns {LangMarkerViolation[]}
 */
function checkLangMarkers(root = process.cwd(), options = {}) {
	const resolvedRoot = path.resolve(root);
	const { rules = DEFAULT_LANG_MARKER_RULES, skippedDirs = [] } = options;
	/** @type {LangMarkerViolation[]} */
	const violations = [];
	const unknown = rules.filter((rule) => !ALL_LANG_MARKER_RULES.includes(rule));

	if (unknown.length > 0) {
		throw new RangeError(`Неизвестное правило языковых маркеров: ${unknown.join(', ')}`);
	}

	for (const filePath of collectSourceFiles(resolvedRoot, resolvedRoot, skippedDirs)) {
		violations.push(
			...checkFileMarkers({ filePath, rules, source: fs.readFileSync(path.join(resolvedRoot, filePath), 'utf8') }),
		);
	}

	return violations.sort((first, second) => first.file.localeCompare(second.file) || first.line - second.line);
}

/**
 * Маркеры, за которыми шаблонного литерала нет: на строке и на значении переменной комментарий
 * не включает ни подсветку `es6-string-html`, ни проверку суффикса `Template` — та ищет маркер
 * перед шаблоном. Такой комментарий только делает правку похожей на выполненную конвенцию.
 *
 * @param {SourceBlock[]} blocks @param {string} filePath @param {string} source
 * @returns {LangMarkerViolation[]}
 */
function collectMarkerViolations(blocks, filePath, source) {
	/** @type {LangMarkerViolation[]} */
	const found = [];

	for (const [index, block] of blocks.entries()) {
		if (block.kind !== 'comment' || !MARKER_COMMENT_REGEXP.test(block.text.trim())) {
			continue;
		}

		const following = findFollowingBlock(blocks, index);
		const gap = source.slice(block.end, following?.start ?? source.length);

		if (following?.kind === 'template' && !NON_SPACE_REGEXP.test(gap)) {
			continue;
		}

		const marker = block.text.trim();

		if (following?.kind === 'quoted') {
			found.push({
				detail: `${marker} перед строкой: \`${formatPreview(following.text)}\``,
				file: filePath,
				line: getLine(source, block.start),
				rule: 'marker-template',
			});
			continue;
		}

		found.push({
			detail: `${marker} не перед шаблоном: \`${formatPreview(gap)}\``,
			file: filePath,
			line: getLine(source, block.start),
			rule: 'marker-template',
		});
	}

	return found;
}

/**
 * Шаблоны, чьё содержимое — разметка, но маркера языка нет: IDE не подсвечивает тело, а язык
 * читается только когда литерал дочитан до конца.
 *
 * @param {SourceBlock[]} blocks @param {string} filePath @param {string} source
 * @returns {LangMarkerViolation[]}
 */
function collectMarkupViolations(blocks, filePath, source) {
	/** @type {LangMarkerViolation[]} */
	const found = [];

	for (const [index, block] of blocks.entries()) {
		if (block.kind !== 'template') {
			continue;
		}

		const body = block.text.slice(1, block.text.endsWith('`') ? -1 : undefined);

		if (!MARKUP_HEAD_REGEXP.test(body) || !MARKUP_TAG_REGEXP.test(body)) {
			continue;
		}

		if (isPatternSource(source, block.start)) {
			continue;
		}

		const preceding = findPrecedingBlock(blocks, index);
		const gap = preceding ? source.slice(preceding.end, block.start) : '';

		if (
			preceding?.kind === 'comment' &&
			MARKER_COMMENT_REGEXP.test(preceding.text.trim()) &&
			!NON_SPACE_REGEXP.test(gap)
		) {
			continue;
		}

		found.push({
			detail: `шаблон с разметкой без маркера: \`${formatPreview(body)}\``,
			file: filePath,
			line: getLine(source, block.start),
			rule: 'markup-marker',
		});
	}

	return found;
}

/** Блок сразу после указанного: между ними не должно быть чужих символов, но зазор читается
 * отдельно — маркер обязан стоять вплотную к литералу.
 * @param {SourceBlock[]} blocks @param {number} index @returns {SourceBlock | undefined} */
function findFollowingBlock(blocks, index) {
	for (let cursor = index + 1; cursor < blocks.length; cursor += 1) {
		const candidate = blocks[cursor];

		if (candidate.start >= blocks[index].end) {
			return candidate;
		}
	}

	return undefined;
}

/** Блок прямо перед указанным: вложенные в интерполяцию тела идут раньше по концу, но внутри
 * по интервалу — их снимать нельзя, маркер внешнего шаблона принадлежит внешнему.
 * @param {SourceBlock[]} blocks @param {number} index @returns {SourceBlock | undefined} */
function findPrecedingBlock(blocks, index) {
	for (let cursor = index - 1; cursor >= 0; cursor -= 1) {
		const candidate = blocks[cursor];

		if (candidate.end <= blocks[index].start) {
			return candidate;
		}
	}

	return undefined;
}

/** @param {LangMarkerViolation[]} violations @returns {string} */
function formatLangMarkerViolations(violations) {
	if (violations.length === 0) {
		return '';
	}

	const lines = violations.map(({ detail, file, line, rule }) => `  ${file}:${line} — ${rule}: ${detail}`);

	return ['❌ error: check-lang-markers — маркеры языка вне конвенции', '', ...lines, ''].join('\n');
}

/** Начало содержимого в отчёте: по нему находку читают, не открывая файл.
 * @param {string} text @returns {string} */
function formatPreview(text) {
	return text.replace(/\s+/gu, ' ').trim().slice(0, PREVIEW_LENGTH);
}

/** Номер строки по смещению: блоки ищутся по позициям, отчёт читается по строкам.
 * @param {string} source @param {number} index @returns {number} */
function getLine(source, index) {
	return source.slice(0, index).split('\n').length;
}

/** Шаблон стоит первым аргументом `RegExp`: его содержимое — паттерн, а не литерал разметки, и
 * маркер называл бы язык, которым оно не является.
 * @param {string} source @param {number} start @returns {boolean} */
function isPatternSource(source, start) {
	return PATTERN_CALL_REGEXP.test(source.slice(Math.max(0, start - PATTERN_LOOKBEHIND_LENGTH), start));
}

/**
 * Гейт маркеров языка: печатает находки и возвращает код возврата.
 * @param {string} [root=process.cwd()] @param {LangMarkerOptions} [options] @returns {number} */
function runLangMarkerCheck(root = process.cwd(), options = {}) {
	const message = formatLangMarkerViolations(checkLangMarkers(root, options));

	if (message) {
		console.error(message);
		return 1;
	}

	return 0;
}

/**
 * Комментарии и литералы исходника в порядке позиций. Тело шаблона между `${` и `}` читается
 * как код, поэтому вложенные литералы и их маркеры видны отдельно: внешний шаблон закрыл бы
 * собой всё содержимое, и проверка искала маркер не у того литерала.
 *
 * @param {string} source @returns {SourceBlock[]}
 */
function scanSourceBlocks(source) {
	/** @type {SourceBlock[]} */
	const blocks = [];

	/** @type {(start: number) => number} */
	function readComment(start) {
		const isLine = source[start + 1] === '/';
		const close = isLine ? source.indexOf('\n', start) : source.indexOf('*/', start + 2);
		const end = close === -1 ? source.length : isLine ? close : close + 2;

		blocks.push({ end, kind: 'comment', start, text: source.slice(start, end) });

		return end;
	}

	/** @type {(start: number) => number} */
	function readQuoted(start) {
		const quote = source[start];
		let index = start + 1;

		while (index < source.length && source[index] !== quote && source[index] !== '\n') {
			index += source[index] === '\\' ? 2 : 1;
		}

		const end = source[index] === quote ? index + 1 : index;

		blocks.push({ end, kind: 'quoted', start, text: source.slice(start, end) });

		return end;
	}

	/** @type {(start: number) => number} */
	function readRegexp(start) {
		const body = REGEXP_BODY_REGEXP.exec(source.slice(start))?.[0];

		return body ? start + body.length : start + 1;
	}

	/** @type {(start: number) => number} */
	function readTemplate(start) {
		let index = start + 1;

		while (index < source.length) {
			const char = source[index];

			if (char === '\\') {
				index += 2;
				continue;
			}

			if (char === '`') {
				break;
			}

			index = char === '$' && source[index + 1] === '{' ? scanCode(index + 2, true) + 1 : index + 1;
		}

		const end = index < source.length ? index + 1 : source.length;

		blocks.push({ end, kind: 'template', start, text: source.slice(start, end) });

		return end;
	}

	/** @type {(from: number, inInterpolation: boolean) => number} */
	function scanCode(from, inInterpolation) {
		let depth = 0;
		let index = from;

		while (index < source.length) {
			const char = source[index];

			if (char === '/' && (source[index + 1] === '/' || source[index + 1] === '*')) {
				index = readComment(index);
				continue;
			}

			if (char === '/' && isRegexpPosition(source.slice(Math.max(0, index - REGEXP_LOOKBEHIND_LENGTH), index))) {
				index = readRegexp(index);
				continue;
			}

			if (char === "'" || char === '"') {
				index = readQuoted(index);
				continue;
			}

			if (char === '`') {
				index = readTemplate(index);
				continue;
			}

			if (char === '{') {
				depth += 1;
			} else if (char === '}') {
				if (inInterpolation && depth === 0) {
					return index;
				}

				depth = Math.max(0, depth - 1);
			}

			index += 1;
		}

		return source.length;
	}

	scanCode(0, false);

	return blocks.sort((first, second) => first.start - second.start);
}

export {
	ALL_LANG_MARKER_RULES,
	DEFAULT_LANG_MARKER_RULES,
	checkFileMarkers,
	checkLangMarkers,
	formatLangMarkerViolations,
	runLangMarkerCheck,
	scanSourceBlocks,
};
