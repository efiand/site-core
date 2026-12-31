/// <reference path="../../types/index.d.ts" />

import fs from 'node:fs';
import path from 'node:path';
import { getExpectedAlphabeticalOrder } from './compare-identifiers.js';
import { maskLiterals } from './source-literals.js';

const REFERENCE_PATH_REGEXP = /^\/\/\/ <reference path="([^"]+)"\s*\/>/u;
const SKIP_DIRS = new Set(['node_modules', 'public', 'tmp', 'vendors']);
const TOP_LEVEL_DECLARATION_REGEXP =
	/^(?:export\s+)?(?:(type|interface)\s+(\w+)|namespace\s+(\w+)|declare\s+const\s+(\w+))/u;
const TYPES_INDEX_FILE = path.join('types', 'index.d.ts');

/** @param {string[]} lines @param {TypeOrderViolation} violation */
function appendOrderViolationLines(lines, { expected, file, names }) {
	const mismatch = findFirstOrderMismatch(names, expected);

	lines.push('', `  ❌ ${formatFilePath(file)}`);

	if (mismatch) {
		lines.push(`    position ${mismatch.index}: ${mismatch.actual} — expected ${mismatch.expected}`);
	}

	lines.push(`    current:  ${names.join(', ')}`, `    expected: ${expected.join(', ')}`);
}

/** @param {string} filePath @param {string} root */
function checkFileGlobalTypeDeclarationOrder(filePath, root) {
	const source = fs.readFileSync(path.join(root, filePath), 'utf8');
	const names = getModuleLevelDeclarationNames(source);

	if (names.length < 2) {
		return null;
	}

	const expected = getExpectedAlphabeticalOrder(names);

	if (names.join(',') === expected.join(',')) {
		return null;
	}

	return { expected, file: filePath, names };
}

/** @param {string} filePath @param {string} root @returns {TypeMemberOrderViolation[]} */
function checkFileGlobalTypeMemberOrder(filePath, root) {
	const source = fs.readFileSync(path.join(root, filePath), 'utf8');
	/** @type {TypeMemberOrderViolation[]} */
	const violations = [];
	/** @type {Set<number>} */
	const checkedBodies = new Set();

	for (const { bodyStart, typePath } of findTypeBodies(source)) {
		if (checkedBodies.has(bodyStart)) {
			continue;
		}

		checkedBodies.add(bodyStart);
		checkTypeBodyMembers(filePath, typePath, source, bodyStart, violations);
	}

	return violations;
}

/** @param {string} [root=process.cwd()] @returns {TypeOrderViolation[]} */
function checkGlobalTypeDeclarationOrder(root = process.cwd()) {
	const resolvedRoot = path.resolve(root);
	/** @type {TypeOrderViolation[]} */
	const violations = [];

	for (const filePath of collectTypeDeclarationFiles(resolvedRoot)) {
		if (filePath === TYPES_INDEX_FILE) {
			continue;
		}

		const violation = checkFileGlobalTypeDeclarationOrder(filePath, resolvedRoot);

		if (violation) {
			violations.push(violation);
		}
	}

	return violations;
}

/** @param {string} [root=process.cwd()] @returns {TypeMemberOrderViolation[]} */
function checkGlobalTypeMemberOrder(root = process.cwd()) {
	const resolvedRoot = path.resolve(root);
	/** @type {TypeMemberOrderViolation[]} */
	const violations = [];

	for (const filePath of collectTypeDeclarationFiles(resolvedRoot)) {
		if (filePath === TYPES_INDEX_FILE) {
			continue;
		}

		violations.push(...checkFileGlobalTypeMemberOrder(filePath, resolvedRoot));
	}

	return violations;
}

/** @param {string} filePath @param {string} typePath @param {string} source @param {number} bodyStart @param {TypeMemberOrderViolation[]} violations */
function checkTypeBodyMembers(filePath, typePath, source, bodyStart, violations) {
	const names = getDirectMemberNames(source, bodyStart);

	if (names.length < 2) {
		return;
	}

	const expected = getExpectedAlphabeticalOrder(names);

	if (names.join(',') === expected.join(',')) {
		return;
	}

	violations.push({ expected, file: filePath, names, typePath });
}

/** @param {string} [root=process.cwd()] @returns {TypeOrderViolation | null} */
function checkTypesIndexReferences(root = process.cwd()) {
	const resolvedRoot = path.resolve(root);
	const indexPath = path.join(resolvedRoot, TYPES_INDEX_FILE);

	if (!fs.existsSync(indexPath)) {
		return null;
	}

	const source = fs.readFileSync(indexPath, 'utf8');
	/** @type {string[]} */
	const paths = [];

	for (const line of source.split(/\r?\n/u)) {
		const match = line.match(REFERENCE_PATH_REGEXP);

		if (match) {
			paths.push(match[1]);
		}
	}

	if (paths.length < 2) {
		return null;
	}

	const expected = getExpectedAlphabeticalOrder(paths);

	if (paths.join(',') === expected.join(',')) {
		return null;
	}

	return { expected, file: TYPES_INDEX_FILE, names: paths };
}

/** @param {string} source @param {number} bodyStart @param {string} typePath @param {Array<{ bodyStart: number, typePath: string }>} bodies */
function collectAnonymousTypeBodies(source, bodyStart, typePath, bodies) {
	const bodyEnd = findMatchingBrace(source, bodyStart);

	if (bodyEnd === -1) {
		return;
	}

	for (let index = bodyStart + 1; index < bodyEnd; index++) {
		if (source[index] !== '{') {
			continue;
		}

		const nestedPath = `${typePath} (anonymous)`;
		bodies.push({ bodyStart: index, typePath: nestedPath });
		collectAnonymousTypeBodies(source, index, nestedPath, bodies);
	}
}

/** @param {string} dir @param {string} root @param {string[]} [out] */
function collectGlobalTypeFiles(dir, root, out = []) {
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		if (SKIP_DIRS.has(entry.name)) {
			continue;
		}

		const absolutePath = path.join(dir, entry.name);

		if (entry.isDirectory()) {
			collectGlobalTypeFiles(absolutePath, root, out);
		} else if (entry.isFile() && entry.name.endsWith('.d.ts')) {
			out.push(path.relative(root, absolutePath));
		}
	}

	return out;
}

/** @param {string} source @param {number} namespaceBodyStart @param {string} namespaceName @param {Array<{ bodyStart: number, typePath: string }>} bodies */
function collectNestedTypeBodies(source, namespaceBodyStart, namespaceName, bodies) {
	const namespaceEnd = findMatchingBrace(source, namespaceBodyStart);

	if (namespaceEnd === -1) {
		return;
	}

	const namespaceSource = source.slice(namespaceBodyStart, namespaceEnd + 1);
	const lines = namespaceSource.split(/\r?\n/u);
	let offset = namespaceBodyStart;

	for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
		const line = lines[lineIndex];
		const interfaceMatch = line.match(/^\s*interface\s+(\w+)/u);
		const typeMatch = line.match(/^\s*type\s+(\w+)\s*=\s*\{/u);

		if (interfaceMatch || typeMatch) {
			const name = interfaceMatch?.[1] ?? typeMatch?.[1] ?? '';
			const bodyStart = source.indexOf('{', offset);

			if (bodyStart !== -1 && bodyStart <= namespaceEnd) {
				const typePath = `${namespaceName}.${name}`;
				bodies.push({ bodyStart, typePath });
				collectAnonymousTypeBodies(source, bodyStart, typePath, bodies);
			}
		}

		offset += line.length + 1;
	}
}

/** @param {string} root @returns {string[]} */
function collectTypeDeclarationFiles(root) {
	const resolvedRoot = path.resolve(root);
	/** @type {string[]} */
	const files = [];

	for (const relativeDir of ['types', path.join('src', 'types')]) {
		const absoluteDir = path.join(resolvedRoot, relativeDir);

		if (fs.existsSync(absoluteDir)) {
			collectGlobalTypeFiles(absoluteDir, resolvedRoot, files);
		}
	}

	return [...new Set(files)].sort();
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

/** @param {string} source @param {number} openBraceIndex */
function findMatchingBrace(source, openBraceIndex) {
	// Скобки считаются по тексту, где не-код погашен: `{` внутри строки или комментария
	// наращивал глубину, и парная скобка не находилась — тело пропускалось бы молча. Маска
	// сохраняет длину и переводы строк, поэтому найденное смещение читается в исходнике.
	const code = maskLiterals(source, { blankRegexps: true });

	if (code[openBraceIndex] !== '{') {
		return -1;
	}

	let depth = 0;

	for (let index = openBraceIndex; index < code.length; index++) {
		if (code[index] === '{') {
			depth++;
		} else if (code[index] === '}') {
			depth--;

			if (depth === 0) {
				return index;
			}
		}
	}

	return -1;
}

/** @param {string} source @returns {Array<{ bodyStart: number, typePath: string }>} */
function findTypeBodies(source) {
	/** @type {Array<{ bodyStart: number, typePath: string }>} */
	const bodies = [];
	// Объявления ищутся по тому же погашенному тексту, что и границы тел: список тел строится
	// по коду, а не по строкам, которые могут оказаться примером типа внутри JSDoc.
	const code = maskLiterals(source, { blankRegexps: true });
	const lines = code.split(/\r?\n/u);
	let offset = 0;

	for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
		const line = lines[lineIndex];
		const interfaceMatch = line.match(/^(?:export\s+)?interface\s+(\w+)/u);
		const typeMatch = line.match(/^(?:export\s+)?type\s+(\w+)\s*=\s*\{/u);
		const namespaceMatch = line.match(/^namespace\s+(\w+)/u);
		const namespacePrefix = getNamespacePrefix(lines, lineIndex);
		let typePath = null;
		let bodyStart = -1;

		if (interfaceMatch) {
			typePath = namespacePrefix ? `${namespacePrefix}.${interfaceMatch[1]}` : interfaceMatch[1];
			bodyStart = offset + line.indexOf('{');
		} else if (typeMatch) {
			typePath = namespacePrefix ? `${namespacePrefix}.${typeMatch[1]}` : typeMatch[1];
			bodyStart = offset + line.indexOf('{');
		} else if (namespaceMatch) {
			bodyStart = offset + line.indexOf('{');

			if (bodyStart !== -1) {
				collectNestedTypeBodies(code, bodyStart, namespaceMatch[1], bodies);
			}
		}

		if (typePath && bodyStart !== -1) {
			bodies.push({ bodyStart, typePath });
			collectAnonymousTypeBodies(code, bodyStart, typePath, bodies);
		}

		offset += line.length + 1;
	}

	return bodies;
}

/** @param {string} filePath */
function formatFilePath(filePath) {
	return filePath.split(path.sep).join('/');
}

/** @param {TypeOrderViolation[]} declarationViolations @param {TypeMemberOrderViolation[]} memberViolations @param {TypeOrderViolation | null} indexViolation */
function formatTypeOrderViolations(declarationViolations, memberViolations, indexViolation) {
	/** @type {string[]} */
	const lines = [];
	const errorCount = declarationViolations.length + memberViolations.length + (indexViolation ? 1 : 0);

	if (indexViolation) {
		lines.push(`❌ error: check-type-order — /// <reference path order in ${TYPES_INDEX_FILE} (1 file)`);
		appendOrderViolationLines(lines, indexViolation);
	}

	if (declarationViolations.length) {
		if (lines.length) {
			lines.push('');
		}

		lines.push(
			`❌ error: check-type-order — top-level type declarations must be in alphabetical order (${declarationViolations.length} file(s))`,
		);

		for (const violation of declarationViolations) {
			appendOrderViolationLines(lines, violation);
		}
	}

	if (memberViolations.length) {
		if (lines.length) {
			lines.push('');
		}

		lines.push(
			`❌ error: check-type-order — type member properties must be in alphabetical order (${memberViolations.length} issue(s))`,
		);

		for (const { expected, file, names, typePath } of memberViolations) {
			const mismatch = findFirstOrderMismatch(names, expected);

			lines.push('', `  ❌ ${formatFilePath(file)} → ${typePath}`);

			if (mismatch) {
				lines.push(`    position ${mismatch.index}: ${mismatch.actual} — expected ${mismatch.expected}`);
			}

			lines.push(`    current:  ${names.join(', ')}`, `    expected: ${expected.join(', ')}`);
		}
	}

	if (errorCount) {
		lines.push('', `Found ${errorCount} error${errorCount === 1 ? '' : 's'}.`);
	}

	return lines.join('\n');
}

/** @param {string} source @param {number} openBraceIndex */
function getDirectMemberNames(source, openBraceIndex) {
	// Имена читаются по тому же погашенному тексту, что и границы тела: кавычка внутри
	// строкового литерала значения (`separator: "'"`) закрывала фантомную строку не там,
	// и члены ниже переставали быть членами верхнего уровня.
	const code = maskLiterals(source, { blankRegexps: true });
	const closeBraceIndex = findMatchingBrace(code, openBraceIndex);

	if (closeBraceIndex === -1) {
		return [];
	}

	/** @type {string[]} */
	const names = [];
	let braceDepth = 0;
	let parenDepth = 0;

	for (let index = openBraceIndex; index <= closeBraceIndex; index++) {
		const character = code[index];

		if (character === '(') {
			parenDepth++;
			continue;
		}

		if (character === ')') {
			parenDepth--;
			continue;
		}

		if (character === '{') {
			braceDepth++;
			continue;
		}

		if (character === '}') {
			braceDepth--;

			if (braceDepth === 0) {
				break;
			}

			continue;
		}

		if (braceDepth !== 1 || parenDepth !== 0) {
			continue;
		}

		const rest = code.slice(index);
		const match = rest.match(/^(\w+)\??:/u);

		if (match) {
			names.push(match[1]);
			index += match[0].length - 1;
		}
	}

	return names;
}

/** @param {string} source */
function getModuleLevelDeclarationNames(source) {
	/** @type {string[]} */
	const names = [];
	// Строки объявлений читаются по погашенному тексту: `declare const` внутри комментария
	// считался верхним объявлением и попадал в список, порядок которого проверяется.
	const code = maskLiterals(source, { blankRegexps: true });

	for (const line of code.split(/\r?\n/u)) {
		const match = line.match(TOP_LEVEL_DECLARATION_REGEXP);

		if (!match) {
			continue;
		}

		names.push(match[2] ?? match[3] ?? match[4] ?? '');
	}

	return names.filter(Boolean);
}

/** @param {string[]} lines @param {number} lineIndex */
function getNamespacePrefix(lines, lineIndex) {
	/** @type {string[]} */
	const namespaces = [];

	for (let index = 0; index < lineIndex; index++) {
		const match = lines[index].match(/^namespace\s+(\w+)/u);

		if (match) {
			namespaces.push(match[1]);
		}
	}

	return namespaces.at(-1) ?? '';
}

/** @param {string} [cwd=process.cwd()] */
function runTypeOrderCheck(cwd = process.cwd()) {
	const indexViolation = checkTypesIndexReferences(cwd);
	const declarationViolations = checkGlobalTypeDeclarationOrder(cwd);
	const memberViolations = checkGlobalTypeMemberOrder(cwd);

	if (indexViolation || declarationViolations.length || memberViolations.length) {
		console.error(formatTypeOrderViolations(declarationViolations, memberViolations, indexViolation));
		process.exit(1);
	}
}

export {
	checkFileGlobalTypeDeclarationOrder,
	checkFileGlobalTypeMemberOrder,
	checkGlobalTypeDeclarationOrder,
	checkGlobalTypeMemberOrder,
	checkTypesIndexReferences,
	collectGlobalTypeFiles,
	collectTypeDeclarationFiles,
	findMatchingBrace,
	formatTypeOrderViolations,
	getDirectMemberNames,
	getModuleLevelDeclarationNames,
	runTypeOrderCheck,
};
