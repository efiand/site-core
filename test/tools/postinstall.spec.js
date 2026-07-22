import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import { ensureHostRuntimeDeps, runHostPostinstall } from '../../tools/lib/postinstall.js';

describe('Инструменты/postinstall', () => {
	describe('ensureHostRuntimeDeps', () => {
		/** @type {string} */
		let hostRoot;

		after(() => {
			if (hostRoot) {
				fs.rmSync(hostRoot, { force: true, recursive: true });
			}
		});

		test('Без site-core в node_modules создаёт common/generated/fonts.js', () => {
			hostRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-runtime-deps-'));
			const jsPath = path.join(hostRoot, 'common', 'generated', 'fonts.js');

			ensureHostRuntimeDeps(hostRoot);

			assert.match(fs.readFileSync(jsPath, 'utf8'), /export const fonts = \[\];/u);
		});

		test('С package.json в coreRoot создаёт common/generated/site-core-version.js', () => {
			hostRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-runtime-deps-'));
			fs.writeFileSync(
				path.join(hostRoot, 'package.json'),
				JSON.stringify({ name: 'site-core', version: '9.8.7' }),
				'utf8',
			);
			const versionPath = path.join(hostRoot, 'common', 'generated', 'site-core-version.js');

			ensureHostRuntimeDeps(hostRoot);

			assert.match(fs.readFileSync(versionPath, 'utf8'), /export const SITE_CORE_VERSION = '9\.8\.7';/u);
		});
	});

	describe('runHostPostinstall', () => {
		/** @type {string} */
		let hostRoot;

		after(() => {
			if (hostRoot) {
				fs.rmSync(hostRoot, { force: true, recursive: true });
			}
		});

		test('Без site-core в node_modules создаёт common/generated/fonts.js', () => {
			hostRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-postinstall-'));
			const jsPath = path.join(hostRoot, 'common', 'generated', 'fonts.js');

			runHostPostinstall(hostRoot);

			assert.match(fs.readFileSync(jsPath, 'utf8'), /export const fonts = \[\];/u);
		});
	});
});
