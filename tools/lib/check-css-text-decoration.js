/// <reference path="../../types/index.d.ts" />

import fs from 'node:fs';
import path from 'node:path';
import { collectCssFiles } from './collect-css-files.js';

const COMMENT_LINE_REGEXP = /^(?:\*|\/\*)/;
const ERROR_HEADER = '❌ error: check-css-text-decoration — сокращённое text-decoration запрещено';
const TEXT_DECORATION_SHORTHAND_REGEXP = /(?:^|[^\w-])text-decoration\s*:/;

/**
 * Сокращённые `text-decoration` в CSS дерева: шортханд сбрасывает
 * `text-decoration-thickness` и `text-decoration-color` из базы global.core.css.
 * Именованные свойства `text-decoration-*` и custom-свойства вроде
 * `--content-link-text-decoration` не считаются.
 * @param {string} [root=process.cwd()] @returns {CssTextDecorationViolation[]}
 */
function checkCssTextDecorationShorthands(root = process.cwd()) {
	const resolvedRoot = path.resolve(root);
	/** @type {CssTextDecorationViolation[]} */
	const violations = [];

	for (const filePath of collectCssFiles(resolvedRoot)) {
		const source = fs.readFileSync(path.join(resolvedRoot, filePath), 'utf8');
		const lines = source.split('\n');

		for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
			const line = lines[lineIndex].trim();

			if (COMMENT_LINE_REGEXP.test(line) || !TEXT_DECORATION_SHORTHAND_REGEXP.test(line)) {
				continue;
			}

			violations.push({
				declaration: line,
				file: filePath,
				line: lineIndex + 1,
			});
		}
	}

	return violations;
}

/** @param {CssTextDecorationViolation[]} violations */
function formatCssTextDecorationViolations(violations) {
	if (!violations.length) {
		return '';
	}

	const lines = violations.map(
		({ declaration, file, line }) =>
			`  ${file}:${line} — ${declaration} (задай text-decoration-line, стиль и цвет — отдельными свойствами)`,
	);

	return [ERROR_HEADER, '', ...lines, ''].join('\n');
}

/** @param {string} [root=process.cwd()] @returns {number} */
function runCssTextDecorationCheck(root = process.cwd()) {
	const violations = checkCssTextDecorationShorthands(root);
	const message = formatCssTextDecorationViolations(violations);

	if (message) {
		console.error(message);
		return 1;
	}

	return 0;
}

export { checkCssTextDecorationShorthands, formatCssTextDecorationViolations, runCssTextDecorationCheck };
