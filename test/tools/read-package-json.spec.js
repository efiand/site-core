import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import { PACKAGE_FILE, readPackageJson } from '../../tools/lib/read-package-json.js';

describe('Инструменты/read-package-json', () => {
	/** @type {string[]} */
	const tempRoots = [];

	after(() => {
		for (const tempRoot of tempRoots) {
			fs.rmSync(tempRoot, { force: true, recursive: true });
		}
	});

	test('PACKAGE_FILE называет имя корневого манифеста', () => {
		assert.equal(PACKAGE_FILE, 'package.json');
	});

	test('readPackageJson разбирает package.json по каталогу корня', () => {
		const root = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-read-package-'));

		tempRoots.push(root);

		const manifest = {
			dependencies: { 'site-core': 'github:efiand/site-core#1.2.3' },
			name: 'site-core',
			version: '1.2.3',
		};

		fs.writeFileSync(path.join(root, PACKAGE_FILE), `${JSON.stringify(manifest)}\n`);

		assert.deepEqual(readPackageJson(root), manifest);
	});
});
