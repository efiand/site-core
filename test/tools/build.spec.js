import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import { hostHasBundleBuild } from '../../tools/lib/host-has-bundle-build.js';

describe('Инструменты/build', () => {
	test('hostHasBundleBuild true при rolldown.config.js в корне хоста', () => {
		const hostRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-build-'));

		try {
			fs.writeFileSync(path.join(hostRoot, 'rolldown.config.js'), /* js */ `export default {};\n`);
			assert.equal(hostHasBundleBuild(hostRoot), true);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('hostHasBundleBuild false без rolldown.config.js', () => {
		const hostRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-build-'));

		try {
			assert.equal(hostHasBundleBuild(hostRoot), false);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});
});
