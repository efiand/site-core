/// <reference path="../../types/index.d.ts" />

import fs from 'node:fs';
import path from 'node:path';
import { collectCssFiles } from './collect-css-files.js';

const SHORT_HEX_COLOR_REGEXP = /#([0-9a-fA-F]{3})(?![0-9a-fA-F])/g;

/** @param {string} [root=process.cwd()] @returns {CssHexViolation[]} */
function checkCssHexColors(root = process.cwd()) {
	const resolvedRoot = path.resolve(root);
	/** @type {CssHexViolation[]} */
	const violations = [];

	for (const filePath of collectCssFiles(resolvedRoot)) {
		const source = fs.readFileSync(path.join(resolvedRoot, filePath), 'utf8');
		const lines = source.split('\n');

		for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
			const line = lines[lineIndex];
			SHORT_HEX_COLOR_REGEXP.lastIndex = 0;
			const match = SHORT_HEX_COLOR_REGEXP.exec(line);

			if (match) {
				violations.push({
					color: match[0],
					file: filePath,
					line: lineIndex + 1,
				});
			}
		}
	}

	return violations;
}

/** @param {CssHexViolation[]} violations */
function formatCssHexViolations(violations) {
	if (!violations.length) {
		return '';
	}

	const lines = violations.map(
		({ color, file, line }) => `  ${file}:${line} — ${color} (используй #rrggbb или #rrggbbaa)`,
	);

	return ['❌ error: check-css-hex — трёхсимвольные hex-цвета запрещены', '', ...lines, ''].join('\n');
}

/** @param {string} [root=process.cwd()] @returns {number} */
function runCssHexCheck(root = process.cwd()) {
	const violations = checkCssHexColors(root);
	const message = formatCssHexViolations(violations);

	if (message) {
		console.error(message);
		return 1;
	}

	return 0;
}

export { checkCssHexColors, formatCssHexViolations, runCssHexCheck };
