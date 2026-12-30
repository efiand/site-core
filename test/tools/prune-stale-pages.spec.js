import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import { pruneStalePages } from '../../tools/lib/prune-stale-pages.js';

/** @type {(files: string[]) => string} */
function createPublicRoot(files) {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-prune-'));

	for (const file of files) {
		const filePath = path.join(root, file);

		fs.mkdirSync(path.dirname(filePath), { recursive: true });
		fs.writeFileSync(filePath, file.endsWith('index.html') ? '<html></html>' : '');
	}

	fs.mkdirSync(path.join(root, 'uploads'), { recursive: true });

	return root;
}

describe('Инструменты/prune-stale-pages', () => {
	test('удаляет страницы прежней сборки и освобождённые каталоги', () => {
		const root = createPublicRoot([
			'index.html',
			path.join('book', 'poem', 'index.html'),
			path.join('images', 'back.webp'),
			path.join('old-book', 'poem', 'index.html'),
		]);

		try {
			const kept = new Set([path.join(root, 'index.html'), path.join(root, 'book', 'poem', 'index.html')]);
			const result = pruneStalePages(root, kept);

			assert.deepEqual(result, { directories: 2, files: 1 });
			assert.equal(fs.existsSync(path.join(root, 'old-book')), false);
			assert.equal(fs.existsSync(path.join(root, 'book', 'poem', 'index.html')), true);
			assert.equal(fs.existsSync(path.join(root, 'index.html')), true);
			assert.equal(fs.existsSync(path.join(root, 'images', 'back.webp')), true);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('файлы не-страниц и пустые от рождения каталоги остаются', () => {
		const root = createPublicRoot([path.join('old-book', 'index.html')]);

		try {
			fs.writeFileSync(path.join(root, 'robots.txt'), 'User-agent: *');

			assert.deepEqual(pruneStalePages(root, new Set()), { directories: 1, files: 1 });
			assert.equal(fs.readdirSync(root).includes('uploads'), true);
			assert.equal(fs.existsSync(path.join(root, 'robots.txt')), true);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('отсутствующий каталог — пустой результат без ошибки', () => {
		assert.deepEqual(pruneStalePages(path.join(os.tmpdir(), 'site-core-prune-нет-такого'), new Set()), {
			directories: 0,
			files: 0,
		});
	});
});
