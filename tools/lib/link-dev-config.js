import fs from 'node:fs';
import path from 'node:path';
import {
	CORE_CONTENT_CSS_REL,
	CORE_COOKIE_CONSENT_CSS_REL,
	CORE_EDITOR_CSS_REL,
	CORE_FORMS_CSS_REL,
	CORE_GLOBAL_CSS_REL,
	HOST_CONTENT_CSS_REL,
	HOST_COOKIE_CONSENT_CSS_REL,
	HOST_EDITOR_CSS_REL,
	HOST_FORMS_CSS_REL,
	HOST_GLOBAL_CSS_REL,
} from '../../common/constants/host-runtime-css.js';

const CORE_BIOME_BIN_PREFIX = './node_modules/@biomejs/';
const CORE_MARKDOWN_PRESET = './config/markdownlint.core.jsonc';
const CORE_WORKFLOW_SCHEMA = './config/github-workflow.schema.json';

/**
 * Symlink на core — если содержимое на хосте 1:1.
 * settings.json — исключение: в `biome.lsp.bin` и `markdownlint.configFile` у хоста nested-путь
 * (`node_modules/site-core/…`), у site-core — прямой (`node_modules/…`, `config/…`);
 * VS Code не умеет extends для settings → postinstall пишет копию с подстановкой.
 */
/** @type {Array<{ link: string; target: string }>} */
const DEFAULT_LINKS = [
	{ link: 'agents/site-core', target: 'agents' },
	{ link: '.editorconfig', target: '.editorconfig' },
	{ link: '.vscode/extensions.json', target: '.vscode/extensions.json' },
];

const HOST_BIOME_BIN_PREFIX = './node_modules/site-core/node_modules/@biomejs/';
const HOST_CORE_CSS_LINKS = [
	{ link: HOST_CONTENT_CSS_REL, target: CORE_CONTENT_CSS_REL },
	{ link: HOST_COOKIE_CONSENT_CSS_REL, target: CORE_COOKIE_CONSENT_CSS_REL },
	{ link: HOST_EDITOR_CSS_REL, target: CORE_EDITOR_CSS_REL },
	{ link: HOST_FORMS_CSS_REL, target: CORE_FORMS_CSS_REL },
	{ link: HOST_GLOBAL_CSS_REL, target: CORE_GLOBAL_CSS_REL },
];
const HOST_MARKDOWN_PRESET = './node_modules/site-core/config/markdownlint.core.jsonc';
const HOST_WORKFLOW_SCHEMA = './node_modules/site-core/config/github-workflow.schema.json';

/** Windows: symlink на файл требует прав, поэтому файл линкуется hardlink'ом, а при отказе — копируется. */
const IS_WINDOWS = process.platform === 'win32';

/** @type {(hostRoot: string, linkPath: string, targetPath: string) => void} */
function ensureLink(hostRoot, linkPath, targetPath) {
	if (!fs.existsSync(targetPath)) {
		console.warn(`site-core-postinstall: skip missing ${path.relative(hostRoot, targetPath)}`);
		return;
	}

	if (isValidLink(linkPath, targetPath)) {
		return;
	}

	fs.mkdirSync(path.dirname(linkPath), { recursive: true });

	try {
		fs.rmSync(linkPath, { force: true, recursive: true });
	} catch {
		// ignore
	}

	// Каталог в Windows линкуется junction'ом — `dir` требует прав администратора.
	const directoryLinkType = IS_WINDOWS ? 'junction' : 'dir';
	const linkType = fs.statSync(targetPath).isDirectory() ? directoryLinkType : 'file';

	try {
		if (linkType === 'file' && IS_WINDOWS) {
			fs.linkSync(targetPath, linkPath);
		} else {
			fs.symlinkSync(targetPath, linkPath, linkType);
		}
	} catch (error) {
		if (linkType === 'file' && IS_WINDOWS && /** @type {NodeJS.ErrnoException} */ (error).code === 'EPERM') {
			fs.copyFileSync(targetPath, linkPath);
			console.warn(
				`Copied ${path.relative(hostRoot, linkPath)} (symlink unavailable; re-run postinstall after site-core updates)`,
			);
			return;
		}

		throw error;
	}

	console.info(`Linked ${path.relative(hostRoot, linkPath)} → ${path.relative(hostRoot, targetPath)}`);
}

/** @type {(leftPath: string, rightPath: string) => boolean} */
function isSameFileContent(leftPath, rightPath) {
	const leftStat = fs.statSync(leftPath);
	const rightStat = fs.statSync(rightPath);

	if (leftStat.size !== rightStat.size) {
		return false;
	}

	return fs.readFileSync(leftPath).equals(fs.readFileSync(rightPath));
}

/** @type {(linkPath: string, targetPath: string) => boolean} */
function isValidLink(linkPath, targetPath) {
	try {
		if (!fs.existsSync(linkPath) || !fs.existsSync(targetPath)) {
			return false;
		}

		const linkStat = fs.statSync(linkPath);
		const targetStat = fs.statSync(targetPath);

		if (linkStat.isDirectory() || targetStat.isDirectory()) {
			return fs.realpathSync(linkPath) === fs.realpathSync(targetPath);
		}

		if (linkStat.ino === targetStat.ino && linkStat.dev === targetStat.dev) {
			return true;
		}

		if (fs.realpathSync(linkPath) === fs.realpathSync(targetPath)) {
			return true;
		}

		return isSameFileContent(linkPath, targetPath);
	} catch {
		return false;
	}
}

/** @type {(hostRoot?: string, links?: Array<{ link: string; target: string }>) => void} */
function linkDevConfig(hostRoot = process.cwd(), links = DEFAULT_LINKS) {
	const coreRoot = path.join(hostRoot, 'node_modules', 'site-core');

	if (!fs.existsSync(coreRoot)) {
		return;
	}

	for (const { link, target } of links) {
		ensureLink(hostRoot, path.join(hostRoot, link), path.join(coreRoot, target));
	}

	writeHostVscodeSettings(hostRoot, coreRoot);
}

/** @type {(hostRoot?: string) => void} */
function linkHostCoreCss(hostRoot = process.cwd()) {
	const coreRoot = path.join(hostRoot, 'node_modules', 'site-core');

	if (!fs.existsSync(coreRoot)) {
		return;
	}

	for (const { link, target } of HOST_CORE_CSS_LINKS) {
		ensureLink(hostRoot, path.join(hostRoot, link), path.join(coreRoot, target));
	}
}

/** @type {(hostRoot: string, coreRoot: string) => void} */
function writeHostVscodeSettings(hostRoot, coreRoot) {
	const sourcePath = path.join(coreRoot, '.vscode/settings.json');
	const destPath = path.join(hostRoot, '.vscode/settings.json');

	if (!fs.existsSync(sourcePath)) {
		console.warn(`site-core-postinstall: skip missing ${path.relative(hostRoot, sourcePath)}`);
		return;
	}

	const patched = fs
		.readFileSync(sourcePath, 'utf8')
		.replaceAll(CORE_BIOME_BIN_PREFIX, HOST_BIOME_BIN_PREFIX)
		.replaceAll(CORE_MARKDOWN_PRESET, HOST_MARKDOWN_PRESET)
		.replaceAll(CORE_WORKFLOW_SCHEMA, HOST_WORKFLOW_SCHEMA);

	fs.mkdirSync(path.dirname(destPath), { recursive: true });

	try {
		fs.rmSync(destPath, { force: true, recursive: true });
	} catch {
		// ignore
	}

	fs.writeFileSync(destPath, patched, 'utf8');
	console.info(`Wrote ${path.relative(hostRoot, destPath)}`);
}

export { DEFAULT_LINKS, HOST_CORE_CSS_LINKS, isValidLink, linkDevConfig, linkHostCoreCss };
