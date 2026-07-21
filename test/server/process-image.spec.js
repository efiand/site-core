import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { setSiteConfig } from '#core/common/lib/site-config.js';
import { createImageProcessor } from '#core/server/lib/process-image.js';

const PNG_1X1 = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
	'base64',
);

describe('Сервер/Process-image', () => {
	/** @type {string} */
	let tempRoot;
	/** @type {typeof fetch | undefined} */
	let previousFetch;

	beforeEach(() => {
		tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-image-'));
		setSiteConfig({ yandexDiskAppName: '' });
		previousFetch = globalThis.fetch;
	});

	afterEach(() => {
		fs.rmSync(tempRoot, { force: true, recursive: true });
		if (previousFetch) {
			globalThis.fetch = previousFetch;
		}
		delete process.env.YADISK_TOKEN;
	});

	test('createImageProcessor пишет webp и avif по resolveVariants', async () => {
		const processImage = createImageProcessor({
			projectRoot: tempRoot,
			resolveOutputPath: (_dir, outputName, ext) => `pictures/${outputName}.${ext}`,
			resolveVariants: () => [{ outputName: 'photo@2x', transform: (source) => source.clone() }],
		});

		await processImage(PNG_1X1, 'photo', 'recipe');

		assert.equal(fs.existsSync(path.join(tempRoot, 'pictures/photo@2x.webp')), true);
		assert.equal(fs.existsSync(path.join(tempRoot, 'pictures/photo@2x.avif')), true);
		assert.equal(fs.existsSync(path.join(tempRoot, 'pictures/photo@1x.webp')), false);
	});

	test('createImageProcessor вызывает upload при yandexDiskAppName и YADISK_TOKEN', async () => {
		/** @type {string[]} */
		const uploadUrls = [];

		globalThis.fetch = async (url, init) => {
			const href = String(url);

			if (href.includes('/resources/upload?')) {
				return /** @type {Response} */ ({
					json: async () => ({ href: 'https://upload.example/put' }),
				});
			}

			if (href === 'https://upload.example/put') {
				uploadUrls.push(href);
				assert.equal(init?.method, 'PUT');
				return /** @type {Response} */ ({ ok: true });
			}

			throw new Error(`Unexpected fetch: ${href}`);
		};

		setSiteConfig({ yandexDiskAppName: 'aromachef' });
		process.env.YADISK_TOKEN = 'token';

		const processImage = createImageProcessor({
			projectRoot: tempRoot,
			resolveOutputPath: (_dir, outputName, ext) => `pictures/${outputName}.${ext}`,
			resolveVariants: () => [{ outputName: 'photo@2x', transform: (source) => source.clone() }],
		});

		await processImage(PNG_1X1, 'photo', 'recipe');

		assert.equal(uploadUrls.length, 2);
	});
});
