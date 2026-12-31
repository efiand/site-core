/// <reference path="../../types/index.d.ts" />

import fs from 'node:fs';
import path from 'node:path';
import { findTopLevelStatementEnd, getTopLevelFunctions } from './check-function-order.js';
import { getExpectedAlphabeticalOrder } from './compare-identifiers.js';
import { maskLiterals } from './source-literals.js';

const MODULE_CONST_NAME_REGEXP = /^[A-Z][A-Z0-9_]*$/u;
const SKIP_DIRS = new Set(['node_modules', 'public', 'tmp', 'vendors']);

/** @param {string[]} lines @param {string} file @param {string[]} names @param {string[]} expected */
function appendOrderViolationLines(lines, file, names, expected) {
	const mismatch = findFirstOrderMismatch(names, expected);

	lines.push('', `  ❌ ${formatFilePath(file)}`);

	if (mismatch) {
		lines.push(`    position ${mismatch.index}: ${mismatch.actual} — expected ${mismatch.expected}`);
	}

	lines.push(`    current:  ${names.join(', ')}`, `    expected: ${expected.join(', ')}`);
}

/** @param {string} [root=process.cwd()] @returns {ConstOrderViolation[]} */
function checkColocatedDtsConstOrder(root = process.cwd()) {
	const resolvedRoot = path.resolve(root);
	/** @type {ConstOrderViolation[]} */
	const violations = [];

	for (const jsFilePath of collectJsFiles(resolvedRoot, resolvedRoot).sort()) {
		const dtsFilePath = jsFilePath.replace(/\.js$/u, '.d.ts');
		const dtsAbsolutePath = path.join(resolvedRoot, dtsFilePath);

		if (!fs.existsSync(dtsAbsolutePath)) {
			continue;
		}

		const violation = checkFileColocatedDtsConstOrder(dtsFilePath, resolvedRoot);

		if (violation) {
			violations.push(violation);
		}
	}

	return violations;
}

/** @param {string} filePath @param {string} root */
function checkFileColocatedDtsConstOrder(filePath, root) {
	const absolutePath = path.join(root, filePath);
	const jsPath = filePath.replace(/\.d\.ts$/u, '.js');
	const jsAbsolutePath = path.join(root, jsPath);

	if (!fs.existsSync(jsAbsolutePath)) {
		return null;
	}

	const declareNames = getDeclareConstNames(fs.readFileSync(absolutePath, 'utf8'));

	if (declareNames.length < 2) {
		return null;
	}

	const expected = getExpectedAlphabeticalOrder(declareNames);

	if (declareNames.join(',') === expected.join(',')) {
		return null;
	}

	return { expected, file: filePath, names: declareNames };
}

/** @param {string} filePath @param {string} source @returns {ConstOrderViolation | null} */
function checkFileModuleConstFunctionPlacement(filePath, source) {
	// Границы сравниваются по одному тексту: имена констант, конец блока констант и начало
	// функции. Каждый сканер считает скобки посимвольно, и `{}` внутри класса символов
	// (`/[{}]/u`) раздвигала глубину там, где её нет, — файл с правильным порядком
	// оказывался нарушенным. Литералы гасятся один раз, смещения при этом не уезжают.
	const code = maskLiterals(source, { blankRegexps: true });
	const constNames = collectUpperSnakeConstNames(code);
	const functions = getTopLevelFunctions(code);

	if (!constNames.length || !functions.length) {
		return null;
	}

	const lastConstEnd = findLastUpperSnakeConstStatementEnd(code);

	if (lastConstEnd === -1) {
		return null;
	}

	const firstFunctionStart = functions[0].blockStart;

	if (firstFunctionStart >= lastConstEnd) {
		return null;
	}

	return {
		expected: ['module UPPER_SNAKE const block before functions'],
		file: filePath,
		names: [functions[0].name],
	};
}

/** @param {string} filePath @param {string} root @returns {ConstOrderViolation[]} */
function checkFileModuleConstOrder(filePath, root) {
	const source = fs.readFileSync(path.join(root, filePath), 'utf8');
	/** @type {ConstOrderViolation[]} */
	const violations = [];
	const names = collectModuleUpperSnakeConstNames(source);

	if (names.length >= 2 && isModuleConstBlock(names)) {
		const expected = getExpectedAlphabeticalOrder(names);

		if (names.join(',') !== expected.join(',')) {
			violations.push({ expected, file: filePath, names });
		}
	}

	const placementViolation = checkFileModuleConstFunctionPlacement(filePath, source);

	if (placementViolation) {
		violations.push(placementViolation);
	}

	return violations;
}

/** @param {string} [root=process.cwd()] @returns {ConstOrderViolation[]} */
function checkModuleConstOrder(root = process.cwd()) {
	const resolvedRoot = path.resolve(root);
	/** @type {ConstOrderViolation[]} */
	const violations = [];

	for (const filePath of collectJsFiles(resolvedRoot, resolvedRoot).sort()) {
		violations.push(...checkFileModuleConstOrder(filePath, resolvedRoot));
	}

	return violations;
}

/** @param {string} dir @param {string} root @param {string[]} [out] */
function collectJsFiles(dir, root, out = []) {
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		if (SKIP_DIRS.has(entry.name)) {
			continue;
		}

		const filePath = path.join(dir, entry.name);

		if (entry.isDirectory()) {
			collectJsFiles(filePath, root, out);
		} else if (entry.isFile() && entry.name.endsWith('.js')) {
			out.push(path.relative(root, filePath));
		}
	}

	return out;
}

/** @param {string} source @returns {string[]} */
function collectModuleUpperSnakeConstNames(source) {
	// Сканер читает литералы посимвольно и не знает про регулярки: кавычка внутри класса
	// символов (`/class="([^"]*)"/u`) открывала фантомную строку до следующей кавычки,
	// и весь блок UPPER_SNAKE ниже становился невидимым.
	return collectUpperSnakeConstNames(maskLiterals(source, { blankRegexps: true }));
}

/** Имена модульных UPPER_SNAKE-констант по тексту, в котором литералы уже погашены.
 * @param {string} code @returns {string[]} */
function collectUpperSnakeConstNames(code) {
	/** @type {string[]} */
	const names = [];
	let lineStart = 0;
	let depth = 0;
	/** @type {string | null} */
	let inString = null;
	let isEscaped = false;

	for (let index = 0; index <= code.length; index++) {
		const character = code[index];

		if (index === code.length || character === '\n') {
			if (!inString && depth === 0) {
				const line = code.slice(lineStart, index);
				const match = line.match(/^(?:export\s+)?const\s+([A-Z][A-Z0-9_]*)\s*=/u);

				if (match) {
					names.push(match[1]);
				}
			}

			lineStart = index + 1;
			isEscaped = false;
			continue;
		}

		if (inString) {
			if (isEscaped) {
				isEscaped = false;
				continue;
			}

			if (character === '\\') {
				isEscaped = true;
				continue;
			}

			if (character === inString) {
				inString = null;
			}

			continue;
		}

		if (character === '"' || character === "'" || character === '`') {
			inString = character;
			continue;
		}

		if (character === '{') {
			depth++;
		} else if (character === '}') {
			depth--;
		}
	}

	return names;
}

/** @param {string[]} names @param {string[]} expected */
function findFirstOrderMismatch(names, expected) {
	for (let index = 0; index < names.length; index++) {
		if (names[index] !== expected[index]) {
			return { actual: names[index], expected: expected[index], index: index + 1 };
		}
	}

	return null;
}

/** @param {string} source @returns {number} */
function findLastModuleUpperSnakeConstStatementEnd(source) {
	return findLastUpperSnakeConstStatementEnd(maskLiterals(source, { blankRegexps: true }));
}

/** Конец последней модульной UPPER_SNAKE-константы по тексту, в котором литералы погашены.
 * @param {string} code @returns {number} */
function findLastUpperSnakeConstStatementEnd(code) {
	let lastConstEnd = -1;
	let lineStart = 0;
	let depth = 0;
	/** @type {string | null} */
	let inString = null;
	let isEscaped = false;

	for (let index = 0; index <= code.length; index++) {
		const character = index < code.length ? code[index] : '\n';

		if (index === code.length || character === '\n') {
			if (!inString && depth === 0) {
				const line = code.slice(lineStart, index);
				const match = line.match(/^(?:export\s+)?const\s+([A-Z][A-Z0-9_]*)\s*=/u);

				if (match) {
					const statementEnd = findTopLevelStatementEnd(code, lineStart, code.length);

					if (statementEnd !== -1) {
						lastConstEnd = statementEnd;
					}
				}
			}

			lineStart = index + 1;
			isEscaped = false;
			continue;
		}

		if (inString) {
			if (isEscaped) {
				isEscaped = false;
				continue;
			}

			if (character === '\\') {
				isEscaped = true;
				continue;
			}

			if (character === inString) {
				inString = null;
			}

			continue;
		}

		if (character === '"' || character === "'" || character === '`') {
			inString = character;
			continue;
		}

		if (character === '{') {
			depth++;
		} else if (character === '}') {
			depth--;
		}
	}

	return lastConstEnd;
}

/** @param {ConstOrderViolation[]} moduleConstViolations @param {ConstOrderViolation[]} dtsConstViolations */
function formatConstOrderViolations(moduleConstViolations, dtsConstViolations) {
	/** @type {string[]} */
	const lines = [];
	const errorCount = moduleConstViolations.length + dtsConstViolations.length;

	if (moduleConstViolations.length) {
		lines.push(
			`❌ error: check-const-order — module const blocks must be in alphabetical order (${moduleConstViolations.length} file(s))`,
		);

		for (const { expected, file, names } of moduleConstViolations) {
			appendOrderViolationLines(lines, file, names, expected);
		}
	}

	if (dtsConstViolations.length) {
		if (lines.length) {
			lines.push('');
		}

		lines.push(
			`❌ error: check-const-order — declare const order in colocated .d.ts (${dtsConstViolations.length} file(s))`,
		);

		for (const { expected, file, names } of dtsConstViolations) {
			appendOrderViolationLines(lines, file, names, expected);
		}
	}

	if (errorCount) {
		lines.push('', `Found ${errorCount} error${errorCount === 1 ? '' : 's'}.`);
	}

	return lines.join('\n');
}

/** @param {string} filePath */
function formatFilePath(filePath) {
	return filePath.split(path.sep).join('/');
}

/** @param {string} source */
function getDeclareConstNames(source) {
	/** @type {string[]} */
	const names = [];

	for (const line of source.split(/\r?\n/u)) {
		const match = line.match(/^declare const\s+(\w+)/u);

		if (match) {
			names.push(match[1]);
		}
	}

	return names;
}

/** @param {string} source @returns {string[][]} */
function getTopLevelConstNameBlocks(source) {
	const names = collectModuleUpperSnakeConstNames(source);

	return names.length >= 2 ? [names] : [];
}

/** @param {string[]} names */
function isModuleConstBlock(names) {
	return names.length >= 2 && names.every((name) => MODULE_CONST_NAME_REGEXP.test(name));
}

/** @param {string} [cwd=process.cwd()] */
function runConstOrderCheck(cwd = process.cwd()) {
	const moduleConstViolations = checkModuleConstOrder(cwd);
	const dtsConstViolations = checkColocatedDtsConstOrder(cwd);

	if (moduleConstViolations.length || dtsConstViolations.length) {
		console.error(formatConstOrderViolations(moduleConstViolations, dtsConstViolations));
		process.exit(1);
	}
}

export {
	checkColocatedDtsConstOrder,
	checkFileColocatedDtsConstOrder,
	checkFileModuleConstFunctionPlacement,
	checkFileModuleConstOrder,
	checkModuleConstOrder,
	collectJsFiles,
	collectModuleUpperSnakeConstNames,
	findLastModuleUpperSnakeConstStatementEnd,
	formatConstOrderViolations,
	getDeclareConstNames,
	getTopLevelConstNameBlocks,
	isModuleConstBlock,
	runConstOrderCheck,
};
