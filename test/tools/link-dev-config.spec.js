import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import { isValidLink } from '../../tools/lib/link-dev-config.js';

describe('Инструменты/link-dev-config', () => {
	describe('isValidLink', () => {
		/** @type {string} */
		let tempRoot;

		after(() => {
			if (tempRoot) {
				fs.rmSync(tempRoot, { force: true, recursive: true });
			}
		});

		test('Hard link с разными realpath, но одним ino считается валидным', () => {
			tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-link-'));
			const targetPath = path.join(tempRoot, 'target.css');
			const linkPath = path.join(tempRoot, 'nested', 'link.css');

			fs.mkdirSync(path.dirname(linkPath), { recursive: true });
			fs.writeFileSync(targetPath, /* css */ `body {}`, 'utf8');
			fs.linkSync(targetPath, linkPath);

			assert.notEqual(fs.realpathSync(linkPath), fs.realpathSync(targetPath));
			assert.equal(isValidLink(linkPath, targetPath), true);
		});

		test('Копия с тем же содержимым считается валидной', () => {
			tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-link-'));
			const targetPath = path.join(tempRoot, 'target.css');
			const copyPath = path.join(tempRoot, 'copy.css');

			fs.writeFileSync(targetPath, /* css */ `body {}`, 'utf8');
			fs.copyFileSync(targetPath, copyPath);

			assert.equal(isValidLink(copyPath, targetPath), true);
		});
	});
});
