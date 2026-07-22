import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import { SITE_CORE_VERSION_REL, generateSiteCoreVersion } from '../../tools/lib/generate-site-core-version.js';

describe('Инструменты/generate-site-core-version', () => {
	describe('generateSiteCoreVersion', () => {
		/** @type {string} */
		let coreRoot;

		after(() => {
			if (coreRoot) {
				fs.rmSync(coreRoot, { force: true, recursive: true });
			}
		});

		test('Пишет SITE_CORE_VERSION из package.json coreRoot', () => {
			coreRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-version-'));
			fs.writeFileSync(
				path.join(coreRoot, 'package.json'),
				JSON.stringify({ name: 'site-core', version: '1.2.3' }),
				'utf8',
			);

			const outputPath = generateSiteCoreVersion(coreRoot);

			assert.equal(outputPath, path.join(coreRoot, SITE_CORE_VERSION_REL));
			assert.match(fs.readFileSync(outputPath, 'utf8'), /export const SITE_CORE_VERSION = '1\.2\.3';/u);
		});

		test('Повторный вызов не меняет mtime site-core-version.js', () => {
			coreRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-version-'));
			fs.writeFileSync(
				path.join(coreRoot, 'package.json'),
				JSON.stringify({ name: 'site-core', version: '1.2.3' }),
				'utf8',
			);

			generateSiteCoreVersion(coreRoot);
			const outputPath = path.join(coreRoot, SITE_CORE_VERSION_REL);
			const firstMtime = fs.statSync(outputPath).mtimeMs;

			generateSiteCoreVersion(coreRoot);
			const secondMtime = fs.statSync(outputPath).mtimeMs;

			assert.equal(secondMtime, firstMtime);
		});

		test('Без package.json в coreRoot возвращает null', () => {
			coreRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-version-'));

			assert.equal(generateSiteCoreVersion(coreRoot), null);
		});
	});
});
