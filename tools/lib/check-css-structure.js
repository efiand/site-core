/// <reference path="../../types/index.d.ts" />

import fs from 'node:fs';
import path from 'node:path';
import { collectCssFiles } from './collect-css-files.js';

/**
 * Набор, записанный в `agents/code-style.md` (§CSS (BEM)): порядок селекторов в файле и
 * свои классы в файле блока. Остальные правила — опции хоста: ядро их не предписывает,
 * и чужие деревья под них не правятся.
 */
const ALL_CSS_STRUCTURE_RULES = ['media-last', 'media-plain', 'media-unique', 'own-block', 'own-element'];

const ATTRIBUTE_BRACKETS_REGEXP = /\[[^\]]*\]/gu;

/** `.core.css` — файл ядра: имя блока в нём то же, что в сегменте до `.css`. */
const BLOCK_FILE_REGEXP = /(?:^|\/)blocks\/([\w-]+)(?:\.core)?\.css$/u;

const CLASS_NAME_REGEXP = /\.([\w-]+)/gu;
const COMMENTS_REGEXP = /\/\*[\s\S]*?\*\//gu;
const DEFAULT_CSS_STRUCTURE_RULES = ['media-last', 'own-block'];
const LEADING_SPACE_REGEXP = /^\s*/u;

/** Правило и `@media` начинаются с непробела, их содержимое — с табуляции. */
const MEDIA_CONDITION_REGEXP = /^@media\s+(.+?)\s*\{$/u;

const MEDIA_LINE_REGEXP = /^@media\b/u;
const RELATIONAL_REGEXP = /\s*[>+~]\s*/gu;
const RULE_LINE_REGEXP = /^[^\s@]/u;
const SELECTOR_BODY_REGEXP = /([^{};]+)\{/gu;
const SPACES_REGEXP = /\s+/gu;
const WIDTH_QUERY_REGEXP = /\(\s*(?:max|min)-width/u;

/**
 * Нарушения структуры CSS-файлов: порядок `@media`, единственность запроса, тип носителя,
 * чужой класс в файле блока и селектор по вложенному тегу. Правила берутся из `rules`;
 * опция хоста меняет строгость дерева, а не смысл правил.
 *
 * @param {string} [root=process.cwd()] @param {CssStructureOptions} [options]
 * @returns {CssStructureViolation[]}
 */
function checkCssStructure(root = process.cwd(), options = {}) {
	const resolvedRoot = path.resolve(root);
	const { allowedClasses = [], includeCoreFiles = false, rules = DEFAULT_CSS_STRUCTURE_RULES } = options;
	/** @type {CssStructureViolation[]} */
	const violations = [];
	// Неизвестный идентификатор правила иначе молча выключает проверку: опечатка в `rules`
	// выглядела бы как зелёный тест.
	const unknown = rules.filter((rule) => !ALL_CSS_STRUCTURE_RULES.includes(rule));

	if (unknown.length > 0) {
		throw new RangeError(`Неизвестное правило структуры CSS: ${unknown.join(', ')}`);
	}

	for (const filePath of collectCssFiles(resolvedRoot)) {
		// Файлы ядро правит у себя: на хосте они приходят symlink'ом postinstall, и
		// проверять их имеет смысл только в самом ядре (`includeCoreFiles`).
		if (!includeCoreFiles && filePath.includes('.core.')) {
			continue;
		}

		violations.push(
			...checkFileStructure({
				allowedClasses,
				filePath,
				rules,
				source: fs.readFileSync(path.join(resolvedRoot, filePath), 'utf8'),
			}),
		);
	}

	return violations.sort((first, second) => first.file.localeCompare(second.file) || first.line - second.line);
}

/**
 * Правила одного файла. `filePath` участвует в проверке: имя файла блока и есть то,
 * какой блок в нём имеет право появляться.
 *
 * @param {{ allowedClasses?: readonly string[], filePath: string, rules?: readonly string[], source: string }} params
 * @returns {CssStructureViolation[]}
 */
function checkFileStructure({ allowedClasses = [], filePath, rules = DEFAULT_CSS_STRUCTURE_RULES, source }) {
	const block = BLOCK_FILE_REGEXP.exec(filePath)?.[1];
	const enabled = new Set(rules);
	const lines = collectTopLevelLines(source);
	const media = lines.filter(({ isMedia }) => isMedia);
	const firstMedia = media[0]?.at ?? 0;
	/** @type {CssStructureViolation[]} */
	const found = [];

	if (firstMedia > 0 && enabled.has('media-last')) {
		// Порядок файла держит каскад читаемым: правило, затесавшееся после `@media`,
		// обгоняет ветку, написанную раньше него, и переопределение перестаёт быть линейным.
		for (const { at, isRule } of lines) {
			if (isRule && at > firstMedia) {
				found.push({ detail: 'правило верхнего уровня после @media', file: filePath, line: at, rule: 'media-last' });
			}
		}
	}

	if (enabled.has('media-unique')) {
		// Два блока с одним условием — два места правки одной и той же ветки.
		/** @type {Map<string, number>} */
		const counts = new Map();

		for (const { condition } of media) {
			counts.set(condition, (counts.get(condition) ?? 0) + 1);
		}

		for (const [condition, count] of counts) {
			if (count > 1) {
				found.push({
					detail: `@media ${condition} ×${count}`,
					file: filePath,
					line: media.find(({ condition: other }) => other === condition)?.at ?? 1,
					rule: 'media-unique',
				});
			}
		}
	}

	if (enabled.has('media-plain')) {
		for (const { at, condition, isMedia } of lines) {
			// `screen and` у шириного запроса сужает ветку произвольно: печать живёт
			// в собственном `@media print`, а на узкой бумаге ветка нужна не меньше.
			if (isMedia && WIDTH_QUERY_REGEXP.test(condition) && !condition.startsWith('(')) {
				found.push({ detail: `@media ${condition}`, file: filePath, line: at, rule: 'media-plain' });
			}
		}
	}

	const selectors =
		block === undefined || !(enabled.has('own-block') || enabled.has('own-element'))
			? []
			: collectRuleSelectors(source);

	if (block !== undefined && enabled.has('own-block')) {
		// Блок живёт в своём файле: чужой класс здесь означает, что блок ищется по двум
		// файлам, а при переносе компонента его стили уедут не с ним.
		for (const { line, selector } of selectors) {
			for (const name of collectClassNames(selector)) {
				if (
					name !== block &&
					!name.startsWith(`${block}__`) &&
					!name.startsWith(`${block}--`) &&
					!allowedClasses.includes(name)
				) {
					found.push({ detail: `${selector} → .${name}`, file: filePath, line, rule: 'own-block' });
				}
			}
		}
	}

	if (block !== undefined && enabled.has('own-element')) {
		for (const { line, selector } of selectors) {
			const units = selector
				.replace(ATTRIBUTE_BRACKETS_REGEXP, '')
				.replace(RELATIONAL_REGEXP, ' ')
				.split(SPACES_REGEXP)
				.filter(Boolean);

			// Ядро оставляет исключение — голый тег внутри своего элемента
			// (`.promo__addition a`); хост, которому нужны только элементы блока,
			// включает это правило сам.
			if (units.some((unit, index) => index > 0 && !unit.startsWith('.'))) {
				found.push({ detail: selector, file: filePath, line, rule: 'own-element' });
			}
		}
	}

	return found;
}

/**
 * Классы, названные в селекторе; скобки атрибутов снимаются, чтобы не ловить точки
 * из значений (`[href$=".pdf"]`).
 * @param {string} selector @returns {string[]} */
function collectClassNames(selector) {
	return [...selector.replace(ATTRIBUTE_BRACKETS_REGEXP, '').matchAll(CLASS_NAME_REGEXP)].map(([, name]) => name);
}

/**
 * Селекторы всех правил файла с номерами строк. Вложенность в `@media` сохранена: её строка
 * начинается с `@` и отсекается, как и преамбула at-rule целиком — запятая делит список условий,
 * а не список селекторов. Список селекторов может идти несколькими строками,
 * а свойство кончается `;` — значит, всё, что стоит перед `{` и не содержит ни `;`, ни
 * скобки, и есть селектор. Номер строки считается по началу каждой части списка, а не по
 * началу группы: между `}` прежнего правила и селектором стоят переводы строк.
 *
 * @param {string} source @returns {{ line: number, selector: string }[]}
 */
function collectRuleSelectors(source) {
	const css = stripCssComments(source);
	/** @type {{ line: number, selector: string }[]} */
	const selectors = [];

	for (const match of css.matchAll(SELECTOR_BODY_REGEXP)) {
		let cursor = match.index ?? 0;
		const parts = (match[1] ?? '').split(',');

		// Преамбула at-rule — список условий, а не селекторов: запятая делит её целиком, и
		// вторая часть запроса (`@media (max-width: 767px), (max-height: 600px)`) без ведущего
		// `@` читалась бы как селектор с вложенным тегом.
		if (parts[0]?.trim().startsWith('@')) {
			continue;
		}

		for (const part of parts) {
			const lead = LEADING_SPACE_REGEXP.exec(part)?.[0].length ?? 0;
			const selector = part.slice(lead).replace(SPACES_REGEXP, ' ').trim();

			if (selector !== '' && !selector.startsWith('@')) {
				selectors.push({ line: css.slice(0, cursor + lead).split('\n').length, selector });
			}

			cursor += part.length + 1;
		}
	}

	return selectors;
}

/** Строки верхнего уровня файла: правило, `@media` и их условия. Отступ читается
 * как вложенность, потому что форматтер его нормализует.
 * @param {string} source @returns {{ at: number, condition: string, isMedia: boolean, isRule: boolean }[]} */
function collectTopLevelLines(source) {
	return stripCssComments(source)
		.split('\n')
		.map((line, index) => ({
			at: index + 1,
			condition: MEDIA_CONDITION_REGEXP.exec(line)?.[1].replace(SPACES_REGEXP, ' ') ?? '',
			isMedia: MEDIA_LINE_REGEXP.test(line),
			isRule: RULE_LINE_REGEXP.test(line) && line.endsWith('{'),
		}));
}

/** @param {CssStructureViolation[]} violations @returns {string} */
function formatCssStructureViolations(violations) {
	if (violations.length === 0) {
		return '';
	}

	const lines = violations.map(({ detail, file, line, rule }) => `  ${file}:${line} — ${rule}: ${detail}`);

	return ['❌ error: check-css-structure — структура CSS-файлов вне конвенции', '', ...lines, ''].join('\n');
}

/** @param {string} [root=process.cwd()] @param {CssStructureOptions} [options] @returns {number} */
function runCssStructureCheck(root = process.cwd(), options = {}) {
	const message = formatCssStructureViolations(checkCssStructure(root, options));

	if (message) {
		console.error(message);
		return 1;
	}

	return 0;
}

/** Комментарии снимаются, но переводы строк внутри них остаются: номера строк отчёта
 * должны совпадать с исходником, а не со срезанным текстом.
 * @param {string} source @returns {string} */
function stripCssComments(source) {
	return source.replace(/\r/gu, '').replace(COMMENTS_REGEXP, (comment) => comment.replace(/[^\n]/gu, ' '));
}

export {
	ALL_CSS_STRUCTURE_RULES,
	DEFAULT_CSS_STRUCTURE_RULES,
	checkCssStructure,
	checkFileStructure,
	formatCssStructureViolations,
	runCssStructureCheck,
};
