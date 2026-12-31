/// <reference path="../../types/index.d.ts" />

import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { setSiteConfig } from '#core/common/lib/site-config.js';
import { createPictureProxyHandler } from '#core/server/lib/picture-proxy.js';

/**
 * Контекст `onStaticRequest`: тело ответа собирается в `chunks`, а `writeHead` обработчик
 * вызывает без возврата результата. Запрос прокси не читает.
 *
 * @param {string} pathname адрес картинки
 */
function createStaticRequestStub(pathname) {
	/** @type {Buffer[]} */
	const chunks = [];
	const stream = new Writable({
		write(/** @type {Buffer} */ chunk, _encoding, callback) {
			chunks.push(chunk);
			callback();
		},
	});
	const response = Object.assign(stream, { writeHead: () => undefined });
	const rawContext = {
		ext: path.extname(pathname),
		pathname,
		req: null,
		res: response,
	};
	const context = /** @type {DevStaticRequestContext} */ (/** @type {unknown} */ (rawContext));

	return { chunks, context, stream };
}

describe('Сервер/picture-proxy', () => {
	/** @type {string} */
	let tempRoot = '';
	/** @type {string | undefined} */
	let previousCwd = '';

	beforeEach(async () => {
		tempRoot = await mkdtemp(path.join(os.tmpdir(), 'picture-proxy-'));
		previousCwd = process.cwd();
		process.chdir(tempRoot);
		setSiteConfig({ baseHost: 'example.com' });
		await mkdir(path.join(tempRoot, 'pictures'), { recursive: true });
		await writeFile(path.join(tempRoot, 'pictures', 'photo.webp'), 'local');
		await writeFile(path.join(tempRoot, 'pictures', 'photo.avif'), 'local-avif');
	});

	afterEach(() => {
		if (previousCwd) {
			process.chdir(previousCwd);
		}
	});

	test('createPictureProxyHandler отдаёт локальный файл', async () => {
		const { chunks, context, stream } = createStaticRequestStub('/pictures/photo.webp');
		const handledPromise = createPictureProxyHandler()(context);

		await finished(stream);
		const handled = await handledPromise;

		assert.equal(handled, true);
		assert.match(Buffer.concat(chunks).toString(), /local/);
	});

	test('createPictureProxyHandler отдаёт локальный avif', async () => {
		const { chunks, context, stream } = createStaticRequestStub('/pictures/photo.avif');
		const handledPromise = createPictureProxyHandler()(context);

		await finished(stream);
		const handled = await handledPromise;

		assert.equal(handled, true);
		assert.match(Buffer.concat(chunks).toString(), /local-avif/);
	});
});
