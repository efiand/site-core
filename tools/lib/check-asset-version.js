/// <reference path="../../types/index.d.ts" />

import fs from 'node:fs';
import path from 'node:path';
import { PACKAGE_FILE } from './read-package-json.js';
import { runGit } from './run-git.js';
import { maskLiterals } from './source-literals.js';

/**
 * Связи ключей реестра по умолчанию — те же, что записаны в § «Кеш-бастинг (хосты)»
 * (`agents/code-style.md`). Издание дополняет их своим `links`: новый ключ появляется вместе
 * с привязкой к файлам, а пустой список снимает ключ из проверки.
 * @type {Record<string, string[]>} */
const DEFAULT_LINKS = {
	CSS: ['src/client/css/**', 'postcss.config.js'],
	JS: ['src/client/**/*.js'],
};

/** Файл, в котором издание держит реестр `version`. */
const DEFAULT_REGISTRY_FILE = 'app/common/configure-site.js';

/**
 * Файлы пина `site-core`: он попадает в URL ассета как `&core=`, поэтому на правке пина кеш
 * промахивается и без движения `version.*` — инкремент здесь не ошибка, а дубль.
 */
const PIN_FILES = ['package-lock.json', PACKAGE_FILE];

/** Начало тела реестра: `version: {` — ключ и открытие блока. */
const VERSION_BLOCK_REGEXP = /\bversion\s*:\s*\{/u;

/**
 * Объявление счётчика в теле реестра: голый идентификатор и число. Значение, собранное из
 * выражения (`CSS: Number(…)`, `CSS: process.env.CSS`), не читается — такой счётчик проверка
 * не судит.
 */
const VERSION_ENTRY_REGEXP = /^\s*([A-Za-z][A-Za-z0-9_]*)\s*:\s*(\d+),?\s*$/u;

/**
 * Регулярка одного сегмента пути: `*` не выходит за границу сегмента, остальные спецсимволы
 * берутся буквально.
 * @param {string} pattern @returns {RegExp} */
function buildSegmentRegexp(pattern) {
	const escaped = pattern.replace(/[^*]+/gu, (chunk) => chunk.replace(/[$()*+.?[\\\]^{|}]/gu, '\\$&'));

	return new RegExp(`^${escaped.replace(/\*/gu, '[^/]*')}$`, 'u');
}

/**
 * Дельта счётчиков `version.*` между рабочим деревом и HEAD. Основанием двигать счётчик служит
 * правка файлов ключа; второй случай — правка пина `site-core`. Инкремент за такую правку — один:
 * `+2` и больше значит, что счётчик двигали «на всякий случай», а завышенное значение уже
 * промахнётся кешем у всех читателей.
 *
 * Проверка судит незакоммиченную правку, а не цикл выпуска: ей нужен только HEAD, — она работает
 * и на неполном клоне, и в дереве, где выпуск не помечен ни тегом, ни коммитом.
 *
 * Без коммита HEAD или без реестра в нём нарушений нет: сравнивать не с чем.
 * @param {string} [root=process.cwd()] @param {AssetVersionOptions} [options]
 * @returns {AssetVersionViolation[]} */
function checkAssetVersion(root = process.cwd(), options = {}) {
	const { links = {}, registryFile = DEFAULT_REGISTRY_FILE } = options;
	const resolvedLinks = { ...DEFAULT_LINKS, ...links };
	const committed = readCommittedRegistry(root, registryFile);

	if (!committed) {
		return [];
	}

	const changed = collectChangedFiles(root);

	// Git не ответил — о разнице судить нечем, а выдумывать нарушение нельзя.
	if (changed === null) {
		return [];
	}

	/** @type {Record<string, { line: number, value: number }>} */
	const working = {};

	for (const entry of readVersionRegistry(root, registryFile)) {
		working[entry.name] = { line: entry.line, value: entry.value };
	}

	/** Правка пина двигает `&core=` в URL ассета — счётчик сбрасывать незачем, но и не нарушение. */
	const pinned = changed.some((file) => PIN_FILES.includes(file));
	/** @type {AssetVersionViolation[]} */
	const violations = [];

	for (const key of Object.keys(resolvedLinks).sort()) {
		const patterns = resolvedLinks[key] ?? [];
		const entry = working[key];
		const head = committed[key];

		// Пустой список связей — ключ снят из проверки; ключ, которого нет в одной из точек,
		// появился вместе с использованием в шаблоне или был снят вместе с ним.
		if (patterns.length === 0 || !entry || head === undefined) {
			continue;
		}

		const delta = entry.value - head;

		if (delta === 0) {
			continue;
		}

		const touched = changed.some((file) =>
			patterns.some((pattern) => matchPathSegments(file.split('/'), pattern.split('/'))),
		);
		const violation = {
			file: registryFile,
			head,
			line: entry.line,
			name: key,
			working: entry.value,
		};

		if (!touched && !pinned) {
			violations.push({
				...violation,
				detail: `ни файлов ключа, ни пина site-core в правках нет, а счётчик — ${head} → ${entry.value}`,
				rule: 'unrelated-bump',
			});
			continue;
		}

		if (delta > 1) {
			violations.push({
				...violation,
				detail: `инкремент — один на ключ за правку, а здесь ${head} → ${entry.value}`,
				rule: 'over-bumped',
			});
		}
	}

	for (const key of Object.keys(working).sort()) {
		const entry = working[key];

		if (entry && !resolvedLinks[key]) {
			violations.push({
				detail: `у ключа нет привязки к файлам — новый \`version.*\` объявляется вместе с ней`,
				file: registryFile,
				head: committed[key] ?? 0,
				line: entry.line,
				name: key,
				rule: 'unlinked-key',
				working: entry.value,
			});
		}
	}

	return violations;
}

/**
 * Пути, изменённые в рабочем дереве относительно HEAD. `git diff` видит и индекс, и правки на
 * диске, но не видит новых файлов — их добавляет `ls-files --others`.
 * @param {string} root @returns {string[] | null} `null`, когда git не ответил */
function collectChangedFiles(root) {
	const diff = runGit(root, ['-c', 'core.quotePath=false', 'diff', '--name-only', '-z', 'HEAD']);
	const untracked = runGit(root, ['-c', 'core.quotePath=false', 'ls-files', '--others', '--exclude-standard', '-z']);

	if (diff === null || untracked === null) {
		return null;
	}

	return [...splitNulPaths(diff), ...splitNulPaths(untracked)];
}

/**
 * Граница объекта по погашенному тексту: счёт скобок ведётся по коду, поэтому `{` из примера
 * в комментарии или из строки её не ломает.
 * @param {string} code @param {number} openBraceIndex @returns {number} позиция за парной `}` или -1 */
function findObjectEnd(code, openBraceIndex) {
	let depth = 0;

	for (let index = openBraceIndex; index < code.length; index += 1) {
		const char = code[index];

		if (char === '{') {
			depth += 1;
			continue;
		}

		if (char === '}') {
			depth -= 1;

			if (depth === 0) {
				return index + 1;
			}
		}
	}

	return -1;
}

/**
 * Нарушения проверки счётчиков в отчёт.
 * @param {AssetVersionViolation[]} violations @returns {string} */
function formatAssetVersionViolations(violations) {
	if (violations.length === 0) {
		return '';
	}

	const lines = violations.map(({ detail, file, line, name }) => `  ${file}:${line} — ${name}: ${detail}`);

	return ['❌ error: check-asset-version — счётчик `version.*` двинут без правки своих файлов', '', ...lines, ''].join(
		'\n',
	);
}

/**
 * Сравнение пути и glob'а по сегментам: `**` покрывает любое число сегментов, в том числе ноль,
 * поэтому `src/client/css/**` читает и `css/site.css`, и `css/common/global.core.css`.
 * @param {string[]} fileSegments @param {string[]} patternSegments @returns {boolean} */
function matchPathSegments(fileSegments, patternSegments) {
	const [head, ...rest] = patternSegments;

	if (head === undefined) {
		return fileSegments.length === 0;
	}

	if (head === '**') {
		return (
			rest.length === 0 || fileSegments.some((_segment, index) => matchPathSegments(fileSegments.slice(index), rest))
		);
	}

	return (
		fileSegments.length > 0 && matchesSegment(fileSegments[0], head) && matchPathSegments(fileSegments.slice(1), rest)
	);
}

/**
 * Один сегмент пути против сегмента glob'а.
 * @param {string} segment @param {string} pattern @returns {boolean} */
function matchesSegment(segment, pattern) {
	if (!pattern.includes('*')) {
		return segment === pattern;
	}

	return buildSegmentRegexp(pattern).test(segment);
}

/**
 * Тело `version: { … }` — пары «ключ → число» с номерами строк. Читается погашенный текст:
 * реестр часто соседствует с комментарием-примером или с шаблоном, где счётчик показан другим
 * значением, — с сырого исходника такая строка читалась бы как объявление.
 * @param {string} source @returns {Array<{ line: number, name: string, value: number }>} */
function parseVersionRegistry(source) {
	const code = maskLiterals(source, { blankRegexps: true });
	const block = VERSION_BLOCK_REGEXP.exec(code);

	if (!block) {
		return [];
	}

	const blockStart = block.index + block[0].length - 1;
	const blockEnd = findObjectEnd(code, blockStart);

	if (blockEnd < 0) {
		return [];
	}

	const braceLine = code.slice(0, blockStart).split('\n').length;
	/** @type {Array<{ line: number, name: string, value: number }>} */
	const entries = [];

	for (const [offset, line] of code.slice(blockStart, blockEnd).split('\n').entries()) {
		const entry = VERSION_ENTRY_REGEXP.exec(line);

		if (entry?.[1] && entry[2]) {
			entries.push({ line: braceLine + offset, name: entry[1], value: Number(entry[2]) });
		}
	}

	return entries;
}

/**
 * Счётчики реестра `version` в HEAD издания — точка отсчёта для правок рабочего дерева.
 * `null` — коммита нет или реестр в него ещё не заведён.
 * @param {string} root @param {string} file @returns {Record<string, number> | null} */
function readCommittedRegistry(root, file) {
	const source = runGit(root, ['show', `HEAD:${file}`]);

	if (source === null) {
		return null;
	}

	/** @type {Record<string, number>} */
	const registry = {};

	for (const { name, value } of parseVersionRegistry(source)) {
		registry[name] = value;
	}

	return registry;
}

/**
 * Счётчики реестра `version` в рабочем дереве.
 * @param {string} [root=process.cwd()] @param {string} [file=DEFAULT_REGISTRY_FILE]
 * @returns {Array<{ line: number, name: string, value: number }>} */
function readVersionRegistry(root = process.cwd(), file = DEFAULT_REGISTRY_FILE) {
	const filePath = path.join(path.resolve(root), file);

	if (!fs.existsSync(filePath)) {
		return [];
	}

	return parseVersionRegistry(fs.readFileSync(filePath, 'utf8'));
}

/**
 * Проверка счётчиков как шаг линтера: 0 — чисто или судить не по чему, 1 — есть находки.
 * @param {string} [root=process.cwd()] @param {AssetVersionOptions} [options] @returns {number} */
function runAssetVersionCheck(root = process.cwd(), options = {}) {
	const message = formatAssetVersionViolations(checkAssetVersion(root, options));

	if (message) {
		console.error(message);
		return 1;
	}

	return 0;
}

/**
 * Пути из вывода git с `-z`.
 * @param {string} output @returns {string[]} */
function splitNulPaths(output) {
	return output.split('\0').filter(Boolean);
}

export {
	DEFAULT_LINKS,
	DEFAULT_REGISTRY_FILE,
	checkAssetVersion,
	collectChangedFiles,
	formatAssetVersionViolations,
	parseVersionRegistry,
	readCommittedRegistry,
	readVersionRegistry,
	runAssetVersionCheck,
};
