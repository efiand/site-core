/// <reference path="../../types/index.d.ts" />

import fs from 'node:fs';
import path from 'node:path';
import { compareIdentifiers } from './compare-identifiers.js';
import { maskLiterals } from './source-literals.js';

const SKIP_DIRS = new Set(['node_modules', 'public', 'tmp', 'vendors']);

/** @param {string} [root=process.cwd()] @returns {FunctionOrderViolation[]} */
function checkColocatedDtsOrder(root = process.cwd()) {
	const resolvedRoot = path.resolve(root);
	/** @type {FunctionOrderViolation[]} */
	const violations = [];

	for (const jsFilePath of collectJsFiles(resolvedRoot, resolvedRoot).sort()) {
		const dtsFilePath = jsFilePath.replace(/\.js$/u, '.d.ts');
		const dtsAbsolutePath = path.join(resolvedRoot, dtsFilePath);

		if (!fs.existsSync(dtsAbsolutePath)) {
			continue;
		}

		const violation = checkFileColocatedDtsOrder(dtsFilePath, resolvedRoot);

		if (violation) {
			violations.push(violation);
		}
	}

	return violations;
}

/** @param {string} filePath @param {string} root */
function checkFileColocatedDtsOrder(filePath, root) {
	const absolutePath = path.join(root, filePath);
	const jsPath = filePath.replace(/\.d\.ts$/u, '.js');
	const jsAbsolutePath = path.join(root, jsPath);

	if (!fs.existsSync(jsAbsolutePath)) {
		return null;
	}

	const declareNames = getDeclareFunctionNames(fs.readFileSync(absolutePath, 'utf8'));

	if (declareNames.length < 2) {
		return null;
	}

	const exportNames = getExportBlockNames(fs.readFileSync(jsAbsolutePath, 'utf8'));
	const exportNameSet = new Set(exportNames);
	const isExportMirror =
		declareNames.length === exportNames.length &&
		declareNames.every((name) => exportNameSet.has(name)) &&
		exportNames.every((name) => declareNames.includes(name));
	const expected = isExportMirror ? exportNames : [...declareNames].sort(compareIdentifiers);

	if (declareNames.join(',') === expected.join(',')) {
		return null;
	}

	return { expected, file: filePath, names: declareNames };
}

/** @param {string} filePath @param {string} root */
function checkFileFunctionBlankLines(filePath, root) {
	const absolutePath = path.join(root, filePath);
	const source = fs.readFileSync(absolutePath, 'utf8');
	const functions = getTopLevelFunctions(source);

	if (functions.length < 2) {
		return [];
	}

	/** @type {FunctionSpacingViolation[]} */
	const violations = [];

	for (let index = 0; index < functions.length - 1; index++) {
		const { bodyEnd, name: before } = functions[index];
		const { blockStart, name: after } = functions[index + 1];

		if (blockStart <= bodyEnd) {
			continue;
		}

		const between = source.slice(bodyEnd, blockStart);

		if (!hasBlankLineBetweenFunctions(between)) {
			violations.push({ after, before, file: filePath });
		}
	}

	return violations;
}

/** @param {string} filePath @param {string} root */
function checkFileFunctionOrder(filePath, root) {
	const absolutePath = path.join(root, filePath);
	const source = fs.readFileSync(absolutePath, 'utf8');
	const functions = getTopLevelFunctions(source);
	const names = functions.map(({ name }) => name);

	if (names.length < 2) {
		return checkRouteHelperPlacement(filePath, functions, source);
	}

	const expected = [...names].sort(compareIdentifiers);

	if (names.join(',') !== expected.join(',')) {
		return { expected, file: filePath, names };
	}

	return checkRouteHelperPlacement(filePath, functions, source);
}

/** @param {string} filePath @param {string} root */
function checkFileJsdocFormatting(filePath, root) {
	const absolutePath = path.join(root, filePath);
	const lines = fs.readFileSync(absolutePath, 'utf8').split(/\r?\n/u);
	/** @type {JsdocFormattingViolation[]} */
	const violations = [];

	for (let index = 0; index < lines.length; index++) {
		const line = lines[index];
		const nextLine = lines[index + 1];
		const lineAfterNext = lines[index + 2];

		if (/^\/\*\* @type/u.test(line) && !/\*\/\s*$/u.test(line) && nextLine === ' */') {
			violations.push({
				file: filePath,
				line: index + 1,
				message: 'JSDoc @type must close on the same line ( */ ), not on the next line',
			});
		}

		if (/^ \* @/u.test(line) && nextLine === '' && lineAfterNext === ' */') {
			violations.push({
				file: filePath,
				line: index + 2,
				message: 'Remove the blank line before */ inside JSDoc',
			});
		}
	}

	return violations;
}

/** @param {string} [root=process.cwd()] @returns {FunctionSpacingViolation[]} */
function checkFunctionBlankLines(root = process.cwd()) {
	const resolvedRoot = path.resolve(root);
	/** @type {FunctionSpacingViolation[]} */
	const violations = [];

	for (const filePath of collectJsFiles(resolvedRoot, resolvedRoot).sort()) {
		violations.push(...checkFileFunctionBlankLines(filePath, resolvedRoot));
	}

	return violations;
}

/** @param {string} [root=process.cwd()] @returns {FunctionOrderViolation[]} */
function checkFunctionOrder(root = process.cwd()) {
	const resolvedRoot = path.resolve(root);
	/** @type {FunctionOrderViolation[]} */
	const violations = [];

	for (const filePath of collectJsFiles(resolvedRoot, resolvedRoot).sort()) {
		const violation = checkFileFunctionOrder(filePath, resolvedRoot);

		if (violation) {
			violations.push(violation);
		}
	}

	return violations;
}

/** @param {string} [root=process.cwd()] @returns {JsdocFormattingViolation[]} */
function checkJsdocFormatting(root = process.cwd()) {
	const resolvedRoot = path.resolve(root);
	/** @type {JsdocFormattingViolation[]} */
	const violations = [];

	for (const filePath of collectJsFiles(resolvedRoot, resolvedRoot).sort()) {
		violations.push(...checkFileJsdocFormatting(filePath, resolvedRoot));
	}

	return violations;
}

/** @param {string} filePath @param {ReturnType<typeof getTopLevelFunctions>} functions @param {string} source */
function checkRouteHelperPlacement(filePath, functions, source) {
	if (!isRouteModule(filePath) || !functions.length) {
		return null;
	}

	const exportStart = findExportBlockStart(source);

	if (exportStart === -1) {
		return null;
	}

	const lastConstEnd = findLastTopLevelConstEnd(source, exportStart);

	for (const { blockStart, name } of functions) {
		if (blockStart >= exportStart) {
			return {
				expected: ['helper functions before export { … }'],
				file: filePath,
				names: [name],
			};
		}

		if (lastConstEnd !== -1 && blockStart < lastConstEnd) {
			return {
				expected: ['helper functions after module constants (functions hoist)'],
				file: filePath,
				names: [name],
			};
		}
	}

	return null;
}

/** Литералы в `'` и `"` не переносятся через сырой перевод строки, поэтому на границе строки
 * кавычка обязана захлопываться: непарная `"` внутри регэкспа или апостроф в комментарии
 * иначе переводят сканер в режим строки до конца файла, и функции ниже перестают находиться.
 * Шаблонный литерал и перевод строки, взятый обратным слэшем, состояние сохраняют.
 * @param {string | null} quote
 * @param {boolean} isEscaped
 * @returns {string | null} */
function closeQuoteAtLineEnd(quote, isEscaped) {
	if (isEscaped || quote === '`') {
		return quote;
	}

	return null;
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

/** @param {string} source @param {number} beforeIndex */
function findExportBlockStart(source, beforeIndex = source.length) {
	const match = source.slice(0, beforeIndex).match(/\nexport\s*\{/u);

	return match?.index === undefined ? -1 : match.index + 1;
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

/** @param {string} source @param {number} functionLineStart */
function findFunctionBlockStart(source, functionLineStart) {
	const lookback = source.slice(Math.max(0, functionLineStart - 4096), functionLineStart);
	const jsdocMatches = [...lookback.matchAll(/\/\*\*[\s\S]*?\*\//gu)];

	for (let index = jsdocMatches.length - 1; index >= 0; index--) {
		const match = jsdocMatches[index];

		if (match.index === undefined) {
			continue;
		}

		const afterComment = lookback.slice(match.index + match[0].length);

		if (/^\s*$/u.test(afterComment)) {
			return functionLineStart - lookback.length + match.index;
		}
	}

	return functionLineStart;
}

/** @param {string} source @param {number} functionLineStart */
function findFunctionBodyEnd(source, functionLineStart) {
	const parameterListEnd = findParameterListEnd(source, functionLineStart);

	if (parameterListEnd === -1) {
		return -1;
	}

	let index = parameterListEnd + 1;
	/** @type {string | null} */
	let inString = null;
	let isEscaped = false;

	while (index < source.length && /\s/u.test(source[index])) {
		index++;
	}

	if (source[index] !== '{') {
		return -1;
	}

	let depth = 0;

	for (; index < source.length; index++) {
		const character = source[index];

		if (character === '\n') {
			inString = closeQuoteAtLineEnd(inString, isEscaped);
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

			if (depth === 0) {
				return index + 1;
			}
		}
	}

	return -1;
}

/** @param {string} source @param {number} beforeIndex */
function findLastTopLevelConstEnd(source, beforeIndex) {
	// Границы ищутся по тексту, где не-код погашен: кавычка внутри класса символов
	// (`/class="([^"]*)"/u`) открывала фантомную строку, и объявления ниже переставали
	// быть верхними. Смещения маска не двигает, поэтому `beforeIndex` остаётся исходным.
	const code = maskLiterals(source, { blankRegexps: true });
	let lastConstEnd = -1;
	/** @type {string | null} */
	let inString = null;
	let isEscaped = false;
	let lineStart = 0;

	for (let index = 0; index <= beforeIndex && index <= code.length; index++) {
		const character = code[index];

		if (index === beforeIndex || index === code.length || character === '\n') {
			inString = closeQuoteAtLineEnd(inString, isEscaped);

			if (!inString) {
				const line = code.slice(lineStart, index);
				const match = line.match(/^(?:export\s+)?(?:const|let)\s+/u);

				if (match) {
					const statementEnd = findTopLevelStatementEnd(code, lineStart, beforeIndex);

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
		}
	}

	return lastConstEnd;
}

/** @param {string} source @param {number} fromIndex */
function findParameterListEnd(source, fromIndex) {
	let index = fromIndex;
	/** @type {string | null} */
	let inString = null;
	let isEscaped = false;

	while (index < source.length && source[index] !== '(') {
		if (source[index] === '\n') {
			inString = closeQuoteAtLineEnd(inString, isEscaped);
			isEscaped = false;
			index++;
			continue;
		}

		if (inString) {
			if (isEscaped) {
				isEscaped = false;
			} else if (source[index] === '\\') {
				isEscaped = true;
			} else if (source[index] === inString) {
				inString = null;
			}

			index++;
			continue;
		}

		if (source[index] === '"' || source[index] === "'" || source[index] === '`') {
			inString = source[index];
		}

		index++;
	}

	if (index >= source.length) {
		return -1;
	}

	let parenDepth = 0;

	for (; index < source.length; index++) {
		const character = source[index];

		if (character === '\n') {
			inString = closeQuoteAtLineEnd(inString, isEscaped);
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

		if (character === '(') {
			parenDepth++;
		} else if (character === ')') {
			parenDepth--;

			if (parenDepth === 0) {
				return index;
			}
		}
	}

	return -1;
}

/** @param {string} source @param {number} fromIndex @param {number} beforeIndex */
function findTopLevelStatementEnd(source, fromIndex, beforeIndex) {
	let index = fromIndex;
	/** @type {string | null} */
	let inString = null;
	let isEscaped = false;
	let parenDepth = 0;
	let bracketDepth = 0;
	let braceDepth = 0;

	for (; index < beforeIndex && index < source.length; index++) {
		const character = source[index];

		if (character === '\n') {
			inString = closeQuoteAtLineEnd(inString, isEscaped);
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

		if (character === '(') {
			parenDepth++;
		} else if (character === ')') {
			parenDepth--;
		} else if (character === '[') {
			bracketDepth++;
		} else if (character === ']') {
			bracketDepth--;
		} else if (character === '{') {
			braceDepth++;
		} else if (character === '}') {
			braceDepth--;
		} else if (character === ';' && parenDepth === 0 && bracketDepth === 0 && braceDepth === 0) {
			return index + 1;
		}
	}

	if (braceDepth === 0) {
		return index;
	}

	return -1;
}

/** @param {string} message */
function formatErrorHeading(message) {
	return `❌ ${message}`;
}

/** @param {string} filePath */
function formatFilePath(filePath) {
	return filePath.split(path.sep).join('/');
}

/** @param {FunctionOrderViolation[]} orderViolations @param {FunctionSpacingViolation[]} spacingViolations @param {JsdocFormattingViolation[]} jsdocViolations @param {FunctionOrderViolation[]} [dtsOrderViolations=[]] */
function formatViolations(orderViolations, spacingViolations, jsdocViolations, dtsOrderViolations = []) {
	/** @type {string[]} */
	const lines = [];
	const errorCount =
		orderViolations.length + spacingViolations.length + jsdocViolations.length + dtsOrderViolations.length;

	if (orderViolations.length) {
		lines.push(
			formatErrorHeading(
				`error: check-function-order — top-level functions must be in alphabetical order (${orderViolations.length} file(s))`,
			),
		);

		for (const { expected, file, names } of orderViolations) {
			const mismatch = findFirstOrderMismatch(names, expected);

			lines.push('', `  ❌ ${formatFilePath(file)}`);

			if (mismatch) {
				lines.push(`    position ${mismatch.index}: ${mismatch.actual} — expected ${mismatch.expected}`);
			}

			lines.push(`    current:  ${names.join(', ')}`, `    expected: ${expected.join(', ')}`);
		}
	}

	if (dtsOrderViolations.length) {
		if (lines.length) {
			lines.push('');
		}

		lines.push(
			formatErrorHeading(
				`error: check-function-order — declare function order in colocated .d.ts (${dtsOrderViolations.length} file(s))`,
			),
		);

		for (const { expected, file, names } of dtsOrderViolations) {
			const mismatch = findFirstOrderMismatch(names, expected);

			lines.push('', `  ❌ ${formatFilePath(file)}`);

			if (mismatch) {
				lines.push(`    position ${mismatch.index}: ${mismatch.actual} — expected ${mismatch.expected}`);
			}

			lines.push(`    current:  ${names.join(', ')}`, `    expected: ${expected.join(', ')}`);
		}
	}

	if (spacingViolations.length) {
		if (lines.length) {
			lines.push('');
		}

		lines.push(
			formatErrorHeading(
				`error: check-function-order — add a blank line between top-level functions (${spacingViolations.length} file(s))`,
			),
		);

		for (const { after, before, file } of spacingViolations) {
			lines.push('', `  ❌ ${formatFilePath(file)}`, `    between: ${before} → ${after}`);
		}
	}

	if (jsdocViolations.length) {
		if (lines.length) {
			lines.push('');
		}

		lines.push(
			formatErrorHeading(`error: check-function-order — fix JSDoc formatting (${jsdocViolations.length} issue(s))`),
		);

		for (const { file, line, message } of jsdocViolations) {
			lines.push('', `  ❌ ${formatFilePath(file)}`, `    line ${line}: ${message}`);
		}
	}

	if (errorCount) {
		lines.push('', `Found ${errorCount} error${errorCount === 1 ? '' : 's'}.`);
	}

	return lines.join('\n');
}

/** @param {string} source */
function getDeclareFunctionNames(source) {
	/** @type {string[]} */
	const names = [];

	for (const line of source.split(/\r?\n/u)) {
		const match = line.match(/^declare (?:async )?function\s+(\w+)/u);

		if (match) {
			names.push(match[1]);
		}
	}

	return names;
}

/** @param {string} source @returns {string[]} */
function getExportBlockNames(source) {
	const match = source.match(/export\s*\{([^}]+)\}/s);

	if (!match) {
		return [];
	}

	/** @type {string[]} */
	const names = [];

	for (const part of match[1].split(',')) {
		const name = part.trim().split(/\s+/).pop();

		if (name) {
			names.push(name);
		}
	}

	return names;
}

/** @param {string} source */
function getTopLevelFunctionNames(source) {
	return getTopLevelFunctions(source).map(({ name }) => name);
}

/** @param {string} source @returns {Array<{ blockStart: number, bodyEnd: number, name: string }>} */
function getTopLevelFunctions(source) {
	// Объявления ищутся, а скобки считаются по тексту, где не-код погашен: `{` внутри
	// класса символов (`/[^{}]*{/u`) ломала глубину, `{` в незакрытом шаблоне глушила файл
	// ниже, и функция исчезала из списка — порядок в файле проверился бы вакуумно. Маска
	// сохраняет длину и переводы строк, поэтому найденные смещения читаются в исходнике.
	const code = maskLiterals(source, { blankRegexps: true });
	/** @type {Array<{ blockStart: number, bodyEnd: number, name: string }>} */
	const functions = [];
	/** @type {string | null} */
	let inString = null;
	let isEscaped = false;
	let lineStart = 0;

	for (let index = 0; index <= code.length; index++) {
		const character = code[index];

		if (index === code.length || character === '\n') {
			inString = closeQuoteAtLineEnd(inString, isEscaped);

			if (!inString) {
				const line = code.slice(lineStart, index);
				const match = line.match(/^(async )?function (\w+)/);

				if (match) {
					// Начало блока — по исходнику: в него входит JSDoc, а маска комментарии снимает.
					const blockStart = findFunctionBlockStart(source, lineStart);
					const bodyEnd = findFunctionBodyEnd(code, lineStart);

					if (bodyEnd !== -1) {
						functions.push({ blockStart, bodyEnd, name: match[2] });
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
		}
	}

	return functions;
}

/** @param {string} between */
function hasBlankLineBetweenFunctions(between) {
	return (between.match(/\r?\n/g) ?? []).length >= 2;
}

/** @param {string} filePath */
function isRouteModule(filePath) {
	return /(?:^|[/\\])routes[/\\]/u.test(filePath);
}

/** @param {string} [cwd=process.cwd()] */
function runFunctionOrderCheck(cwd = process.cwd()) {
	const orderViolations = checkFunctionOrder(cwd);
	const spacingViolations = checkFunctionBlankLines(cwd);
	const jsdocViolations = checkJsdocFormatting(cwd);
	const dtsOrderViolations = checkColocatedDtsOrder(cwd);

	if (orderViolations.length || spacingViolations.length || jsdocViolations.length || dtsOrderViolations.length) {
		console.error(formatViolations(orderViolations, spacingViolations, jsdocViolations, dtsOrderViolations));
		process.exit(1);
	}
}

export {
	checkColocatedDtsOrder,
	checkFileColocatedDtsOrder,
	checkFileFunctionBlankLines,
	checkFileFunctionOrder,
	checkFileJsdocFormatting,
	checkFunctionBlankLines,
	checkFunctionOrder,
	checkJsdocFormatting,
	checkRouteHelperPlacement,
	collectJsFiles,
	findExportBlockStart,
	findFirstOrderMismatch,
	findFunctionBlockStart,
	findFunctionBodyEnd,
	findLastTopLevelConstEnd,
	findParameterListEnd,
	findTopLevelStatementEnd,
	formatErrorHeading,
	formatFilePath,
	formatViolations,
	getDeclareFunctionNames,
	getExportBlockNames,
	getTopLevelFunctionNames,
	getTopLevelFunctions,
	hasBlankLineBetweenFunctions,
	isRouteModule,
	runFunctionOrderCheck,
};
