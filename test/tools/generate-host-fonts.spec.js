import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import { generateHostFonts, hasHostFontFiles } from '../../tools/lib/generate-host-fonts.js';

describe('Инструменты/generate-host-fonts', () => {
	describe('generateHostFonts', () => {
		/** @type {string} */
		let hostRoot;

		after(() => {
			if (hostRoot) {
				fs.rmSync(hostRoot, { force: true, recursive: true });
			}
		});

		test('Без public/fonts не создаёт fonts.generated.css и пустой каталог fonts', () => {
			hostRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-fonts-'));
			const cssPath = path.join(hostRoot, 'src', 'client', 'css', 'common', 'fonts.generated.css');
			const fontsDir = path.join(hostRoot, 'public', 'fonts');

			assert.equal(hasHostFontFiles(hostRoot), false);

			const result = generateHostFonts(hostRoot);

			assert.deepEqual(result.fonts, []);
			assert.equal(fs.existsSync(cssPath), false);
			assert.equal(fs.existsSync(fontsDir), false);
		});

		test('Удаляет устаревший fonts.generated.css, если .woff2 в каталоге нет', () => {
			hostRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-fonts-'));
			const cssPath = path.join(hostRoot, 'src', 'client', 'css', 'common', 'fonts.generated.css');

			fs.mkdirSync(path.dirname(cssPath), { recursive: true });
			fs.writeFileSync(cssPath, '@font-face {}', 'utf8');
			fs.mkdirSync(path.join(hostRoot, 'public', 'fonts'), { recursive: true });

			generateHostFonts(hostRoot);

			assert.equal(fs.existsSync(cssPath), false);
		});
	});
});
