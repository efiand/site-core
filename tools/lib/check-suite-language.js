/// <reference path="../../types/index.d.ts" />

import fs from 'node:fs';
import path from 'node:path';
import { scanSourceBlocks } from './check-lang-markers.js';
import { collectSourceFiles } from './check-naming.js';

/**
 * Ширина окна перед литералом, в которой ищется открывающий вызов: `describe`, `test` или `it`
 * вместе с модификатором (`.serial`, `.only`) влезают в неё с запасом, а целиком префикс файла
 * читать не нужно — проверка идёт по каждому литералу.
 */
const CALL_WINDOW_LENGTH = 64;

/** Кириллица в заголовке: достаточно одного символа — технический текст вокруг неё не находка. */
const CYRILLIC_REGEXP = /[\u0400-\u04FF]/u;

/**
 * Форма имени экспорта: camelCase с малой буквы. UPPER_SNAKE (`SITE_CORE_VERSION`) и имена
 * с заглавной — это константы и классы, заголовок сюиты так не называют.
 */
const EXPORT_NAME_REGEXP = /^[a-z][A-Za-z0-9_$]*$/u;

/** Alias переименованного спецификатора: `import { a as b }` наружу отдаёт `b`. */
const IMPORT_ALIAS_REGEXP = /\bas\s+([A-Za-z_$][\w$]*)\s*$/u;

/** Именованные импорты модуля: `import { a, b as c } from '…'` — связка скобок до `from`. */
const IMPORT_SPECIFIERS_REGEXP = /\bimport\s*(?:[\w$]+\s*,\s*)?\{([^}]*)\}\s*from\s*['"]/gu;

/** Проверка читает только спеки: фикстурные модули `test/` заголовков сюит не содержат. */
const SPEC_FILE_REGEXP = /\.spec\.js$/u;

/**
 * Вызов, чей первый аргумент — заголовок. Граница имени снимает формы вроде `mydescribe(`,
 * цепочка модификаторов — `test.serial.only(`; якорь по концу окна обязателен: литерал обязан
 * следовать за `(` через пробелы, иначе проверка читала бы заголовком любую строку файла.
 */
const SUITE_CALL_REGEXP = /(?<![A-Za-z0-9_$.])(describe|it|test)(?:\.[A-Za-z0-9_]+)*\(\s*$/u;

/**
 * Заголовки `describe` / `test` вне конвенции «на русском» (`agents/testing.md`).
 *
 * Разбираются литералы, стоящие первым аргументом вызова, — не строки файла вообще: фикстуры
 * чужих проверок держат `describe('…')` внутри строковых значений, и такой литерал заголовком
 * не является.
 *
 * @param {{ filePath: string, source: string }} params
 * @returns {SuiteLanguageViolation[]}
 */
function checkFileSuiteTitles({ filePath, source }) {
	const blocks = scanSourceBlocks(source);
	const masked = maskBlocks(blocks, source);
	const importedNames = collectImportedNames(source);
	/** @type {SuiteLanguageViolation[]} */
	const violations = [];

	for (const block of blocks) {
		if (block.kind !== 'quoted' && block.kind !== 'template') {
			continue;
		}

		const call = readSuiteCall(masked, block.start);

		if (call === '') {
			continue;
		}

		const title = readTitleText(block.text);

		if (CYRILLIC_REGEXP.test(title) || isExportNameTitle({ call, importedNames, title })) {
			continue;
		}

		violations.push({
			call,
			detail: `заголовок «${title}» без кириллицы`,
			file: filePath,
			line: getLine(source, block.start),
			rule: 'title-language',
			title,
		});
	}

	return violations;
}

/**
 * Латинские заголовки в дереве издания. Спеки читаются в каталоге `test/` — там, где их ждёт
 * `npm test`; дерева без этого каталога проверка не судит (издание без спеков — не нарушение).
 *
 * @param {string} [root=process.cwd()] @param {{ skippedDirs?: readonly string[] }} [options]
 * @returns {SuiteLanguageViolation[]}
 */
function checkSuiteLanguage(root = process.cwd(), options = {}) {
	const resolvedRoot = path.resolve(root);
	const { skippedDirs = [] } = options;
	const suiteRoot = path.join(resolvedRoot, 'test');

	if (!fs.existsSync(suiteRoot)) {
		return [];
	}

	/** @type {SuiteLanguageViolation[]} */
	const violations = [];

	for (const filePath of collectSourceFiles(suiteRoot, resolvedRoot, skippedDirs)) {
		if (!SPEC_FILE_REGEXP.test(filePath)) {
			continue;
		}

		violations.push(
			...checkFileSuiteTitles({ filePath, source: fs.readFileSync(path.join(resolvedRoot, filePath), 'utf8') }),
		);
	}

	return violations.sort((first, second) => first.file.localeCompare(second.file) || first.line - second.line);
}

/**
 * Имена, которые модуль получает извне: конвенция разрешает вложенному `describe` называть
 * проверяемый экспорт, а экспорт спек именно импортирует. Переименованный спецификатор
 * (`import { a as b }`) даётся именем, под которым он виден в файле.
 *
 * @param {string} source @returns {Set<string>}
 */
function collectImportedNames(source) {
	/** @type {Set<string>} */
	const names = new Set();

	for (const match of source.matchAll(IMPORT_SPECIFIERS_REGEXP)) {
		for (const specifier of match[1].split(',')) {
			const name = IMPORT_ALIAS_REGEXP.exec(specifier)?.[1] ?? specifier.trim();

			if (name !== '') {
				names.add(name);
			}
		}
	}

	return names;
}

/** @param {SuiteLanguageViolation[]} violations @returns {string} */
function formatSuiteLanguageViolations(violations) {
	if (violations.length === 0) {
		return '';
	}

	const lines = violations.map(({ detail, file, line, rule }) => `  ${file}:${line} — ${rule}: ${detail}`);

	return ['❌ error: check-suite-language — describe/test вне конвенции «на русском»', '', ...lines, ''].join('\n');
}

/**
 * Номер строки литерала: блоки ищутся по позициям, отчёт читается по строкам.
 *
 * @param {string} source @param {number} index @returns {number}
 */
function getLine(source, index) {
	return source.slice(0, index).split('\n').length;
}

/**
 * Латинский заголовок, называющий проверяемый экспорт: исключение конвенции для вложенного
 * `describe` (`Инструменты/postinstall` → `describe('ensureHostRuntimeDeps')`). `test` под
 * исключение не попадает — кейс называет проверяемое поведение, а это проза.
 *
 * @param {{ call: string, importedNames: Set<string>, title: string }} params @returns {boolean} */
function isExportNameTitle({ call, importedNames, title }) {
	return call === 'describe' && EXPORT_NAME_REGEXP.test(title) && importedNames.has(title);
}

/**
 * Литералы и комментарии вытесняются пробелами, переводы строк сохраняются: по такой копии
 * видно, что стоит перед литералом в коде, и при этом номера строк отчёта не уезжают.
 * Интерполяция отдаёт и вложенные блоки — перекрытие интервалов безопасно, пробел ещё раз
 * пробелом и остаётся.
 *
 * @param {SourceBlock[]} blocks @param {string} source @returns {string}
 */
function maskBlocks(blocks, source) {
	let masked = '';
	let cursor = 0;

	for (const block of blocks) {
		if (block.start < cursor) {
			continue;
		}

		masked += source.slice(cursor, block.start) + block.text.replace(/[^\n]/gu, ' ');
		cursor = block.end;
	}

	return masked + source.slice(cursor);
}

/**
 * Имя вызова, первым аргументом которого идёт литерал: `describe`, `it`, `test` — или пустая
 * строка, если литерал заголовком не является.
 *
 * @param {string} masked @param {number} start @returns {string}
 */
function readSuiteCall(masked, start) {
	const window = masked.slice(Math.max(0, start - CALL_WINDOW_LENGTH), start);

	return SUITE_CALL_REGEXP.exec(window)?.[1] ?? '';
}

/**
 * Содержимое литерала без кавычек: незакрытый на конец файла шаблон снимается как есть.
 *
 * @param {string} text @returns {string}
 */
function readTitleText(text) {
	const [quote] = text;

	return quote === text.at(-1) && text.length > 1 ? text.slice(1, -1) : text;
}

/**
 * Гейт языка заголовков: печатает находки и возвращает код возврата.
 *
 * @param {string} [root=process.cwd()] @param {{ skippedDirs?: readonly string[] }} [options]
 * @returns {number}
 */
function runSuiteLanguageCheck(root = process.cwd(), options = {}) {
	const message = formatSuiteLanguageViolations(checkSuiteLanguage(root, options));

	if (message) {
		console.error(message);
		return 1;
	}

	return 0;
}

export {
	checkFileSuiteTitles,
	checkSuiteLanguage,
	collectImportedNames,
	formatSuiteLanguageViolations,
	runSuiteLanguageCheck,
};
