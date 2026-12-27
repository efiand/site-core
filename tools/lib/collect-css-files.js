import fs from 'node:fs';
import path from 'node:path';

const SKIP_DIRS = new Set(['dist', 'node_modules', 'public', 'tmp', 'vendors']);

/**
 * Относительные пути CSS-файлов дерева (через `/`), по алфавиту.
 * @param {string} [root=process.cwd()] @returns {string[]}
 */
function collectCssFiles(root = process.cwd()) {
	const resolvedRoot = path.resolve(root);

	return walkCssFiles(resolvedRoot, resolvedRoot).sort();
}

/** @param {string} dir @param {string} root @returns {string[]} */
function walkCssFiles(dir, root) {
	/** @type {string[]} */
	const files = [];

	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		if (SKIP_DIRS.has(entry.name)) {
			continue;
		}

		const absolutePath = path.join(dir, entry.name);

		if (entry.isDirectory()) {
			files.push(...walkCssFiles(absolutePath, root));
			continue;
		}

		if (entry.isFile() && entry.name.endsWith('.css')) {
			files.push(path.relative(root, absolutePath).replace(/\\/g, '/'));
		}
	}

	return files;
}

export { collectCssFiles };
