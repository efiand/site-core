import fs from 'node:fs';
import path from 'node:path';
import { HOST_FONTS_CSS_REL } from '../../common/constants/host-runtime-css.js';
import { parseFontFilename, renderFontFace } from '../../common/lib/parse-font-filename.js';

/** @type {(hostRoot: string) => { cssPath: string; fonts: string[]; jsPath: string }} */
function generateHostFonts(hostRoot) {
	const coreRoot = resolveCoreRoot(hostRoot);
	const fontsDir = path.join(hostRoot, 'public', 'fonts');
	const cssPath = path.join(hostRoot, HOST_FONTS_CSS_REL);
	const jsPath = path.join(coreRoot, 'common', 'generated', 'fonts.js');

	if (!hasHostFontFiles(hostRoot)) {
		removeStaleHostFontsCss(hostRoot);
		const isJsWritten = writeFontsRegistry(jsPath, []);

		console.info(`Skipped ${path.relative(hostRoot, cssPath)} (no .woff2 in public/fonts)`);

		if (isJsWritten) {
			console.info(`Generated ${path.relative(coreRoot, jsPath)}`);
		}

		return { cssPath, fonts: [], jsPath };
	}

	if (!fs.existsSync(fontsDir)) {
		fs.mkdirSync(fontsDir, { recursive: true });
	}

	/** @type {Map<string, { canonicalName: string; familyName: string; italic: boolean; weight: number }>} */
	const fontsByCanonical = new Map();

	for (const entry of fs.readdirSync(fontsDir, { withFileTypes: true })) {
		if (!entry.isFile() || !entry.name.toLowerCase().endsWith('.woff2')) {
			continue;
		}

		const parsed = parseFontFilename(entry.name);
		if (!parsed) {
			console.warn(`site-core-postinstall: skip unrecognized font ${entry.name}`);
			continue;
		}

		const sourcePath = path.join(fontsDir, entry.name);
		const targetPath = path.join(fontsDir, parsed.canonicalName);

		if (sourcePath !== targetPath) {
			if (fs.existsSync(targetPath)) {
				fs.rmSync(targetPath);
			}
			fs.renameSync(sourcePath, targetPath);
			console.info(`Renamed ${entry.name} → ${parsed.canonicalName}`);
		}

		fontsByCanonical.set(parsed.canonicalName, { ...parsed, canonicalName: parsed.canonicalName });
	}

	const fonts = [...fontsByCanonical.keys()].sort();
	const css = [...fontsByCanonical.values()]
		.sort((left, right) => left.canonicalName.localeCompare(right.canonicalName))
		.map(renderFontFace)
		.join('\n');

	fs.mkdirSync(path.dirname(cssPath), { recursive: true });
	const isCssWritten = writeFileIfChanged(cssPath, css);
	const isJsWritten = writeFontsRegistry(jsPath, fonts);

	if (isCssWritten) {
		console.info(`Generated ${path.relative(hostRoot, cssPath)} (${fonts.length} @font-face)`);
	}

	if (isJsWritten) {
		console.info(`Generated ${path.relative(coreRoot, jsPath)}`);
	}

	return { cssPath, fonts, jsPath };
}

/** @type {(hostRoot: string) => boolean} */
function hasHostFontFiles(hostRoot) {
	const fontsDir = path.join(hostRoot, 'public', 'fonts');

	if (!fs.existsSync(fontsDir)) {
		return false;
	}

	return fs.readdirSync(fontsDir).some((filename) => filename.toLowerCase().endsWith('.woff2'));
}

/** @type {(cssPath: string) => void} */
function removeStaleFontsCss(cssPath) {
	if (fs.existsSync(cssPath)) {
		fs.rmSync(cssPath);
	}
}

/** @type {(hostRoot: string) => void} */
function removeStaleHostFontsCss(hostRoot) {
	removeStaleFontsCss(path.join(hostRoot, HOST_FONTS_CSS_REL));
}

/** @type {(hostRoot: string) => string} */
function resolveCoreRoot(hostRoot) {
	const linkedCore = path.join(hostRoot, 'node_modules', 'site-core');

	if (fs.existsSync(linkedCore)) {
		return fs.realpathSync(linkedCore);
	}

	return hostRoot;
}

/** @type {(filePath: string, content: string) => boolean} */
function writeFileIfChanged(filePath, content) {
	if (fs.existsSync(filePath) && fs.readFileSync(filePath, 'utf8') === content) {
		return false;
	}

	fs.writeFileSync(filePath, content, 'utf8');
	return true;
}

/** @type {(jsPath: string, fonts: string[]) => boolean} */
function writeFontsRegistry(jsPath, fonts) {
	fs.mkdirSync(path.dirname(jsPath), { recursive: true });

	const fontsExport = fonts.length ? `[\n${fonts.map((filename) => `\t'${filename}'`).join(',\n')},\n]` : '[]';

	const js = /* js */ `/** @type {readonly string[]} */
export const fonts = ${fontsExport};
`;

	return writeFileIfChanged(jsPath, js);
}

export {
	generateHostFonts,
	hasHostFontFiles,
	removeStaleFontsCss,
	removeStaleHostFontsCss,
	resolveCoreRoot,
	writeFileIfChanged,
	writeFontsRegistry,
};
