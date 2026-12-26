import { isBuiltin } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolvePackageDir } from './resolve-bin.js';

/** @type {Record<string, string>} */
const PKG_ENTRIES = {
	'fast-xml-validator': 'src/fxv.js',
	'html-validate': 'dist/esm/index.js',
	'posthtml-bem-linter': 'dist/index.js',
	rolldown: 'dist/index.mjs',
};

const VENDORS = new Set(['fast-xml-validator', 'html-validate', 'posthtml-bem-linter', 'rolldown']);

/** @type {import('node:module').ResolveHook} */
async function resolve(specifier, context, nextResolve) {
	if (isBuiltin(specifier) || specifier.startsWith('node:') || specifier.startsWith('#')) {
		return nextResolve(specifier, context);
	}

	const [pkgName, ...subpath] = specifier.split('/');
	if (!VENDORS.has(pkgName)) {
		return nextResolve(specifier, context);
	}

	const pkgDir = resolvePackageDir(pkgName, process.cwd());

	if (!pkgDir) {
		return nextResolve(specifier, context);
	}

	const entry = subpath.length ? path.join(pkgDir, ...subpath) : path.join(pkgDir, PKG_ENTRIES[pkgName] ?? '');

	return nextResolve(pathToFileURL(entry).href, context);
}

export { PKG_ENTRIES, VENDORS, resolve };
