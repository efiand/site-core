import fs from 'node:fs';
import path from 'node:path';

const SHORT_HEX_COLOR = /#([0-9a-fA-F]{3})(?![0-9a-fA-F])/g;
const SKIP_DIRS = new Set(['node_modules', 'public', 'tmp', 'vendors']);

/** @param {string} [root=process.cwd()] @returns {CssHexViolation[]} */
function checkCssHexColors(root = process.cwd()) {
	const resolvedRoot = path.resolve(root);
	/** @type {CssHexViolation[]} */
	const violations = [];

	for (const filePath of collectCssFiles(resolvedRoot, resolvedRoot).sort()) {
		const source = fs.readFileSync(path.join(resolvedRoot, filePath), 'utf8');
		const lines = source.split('\n');

		for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
			const line = lines[lineIndex];
			SHORT_HEX_COLOR.lastIndex = 0;
			const match = SHORT_HEX_COLOR.exec(line);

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

/** @param {string} dir @param {string} root @returns {string[]} */
function collectCssFiles(dir, root) {
	/** @type {string[]} */
	const files = [];

	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		if (SKIP_DIRS.has(entry.name)) {
			continue;
		}

		const absolutePath = path.join(dir, entry.name);

		if (entry.isDirectory()) {
			files.push(...collectCssFiles(absolutePath, root));
			continue;
		}

		if (entry.isFile() && entry.name.endsWith('.css')) {
			files.push(path.relative(root, absolutePath).replace(/\\/g, '/'));
		}
	}

	return files;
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
