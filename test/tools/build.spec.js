import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import { hasHostBundleBuild } from '../../tools/lib/has-host-bundle-build.js';

describe('Инструменты/build', () => {
	test('hasHostBundleBuild true при rolldown.config.js в корне хоста', () => {
		const hostRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-build-'));

		try {
			fs.writeFileSync(path.join(hostRoot, 'rolldown.config.js'), /* js */ `export default {};\n`);
			assert.equal(hasHostBundleBuild(hostRoot), true);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('hasHostBundleBuild false без rolldown.config.js', () => {
		const hostRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-build-'));

		try {
			assert.equal(hasHostBundleBuild(hostRoot), false);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});
});
