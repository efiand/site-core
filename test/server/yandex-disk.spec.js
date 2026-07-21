import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { setSiteConfig } from '#core/common/lib/site-config.js';
import { download, upload } from '#core/server/lib/yandex-disk.js';

describe('Сервер/Yandex.Disk', () => {
	/** @type {typeof fetch | undefined} */
	let previousFetch;

	beforeEach(() => {
		setSiteConfig({ yandexDiskAppName: 'aromachef' });
		process.env.YADISK_TOKEN = 'test-token';
		previousFetch = globalThis.fetch;
	});

	afterEach(() => {
		if (previousFetch) {
			globalThis.fetch = previousFetch;
		}
		delete process.env.YADISK_TOKEN;
		setSiteConfig({ yandexDiskAppName: '' });
	});

	test('upload использует yandexDiskAppName в path', async () => {
		/** @type {string | undefined} */
		let uploadPath;

		globalThis.fetch = async (url, init) => {
			const href = String(url);

			if (href.includes('/resources/upload?')) {
				uploadPath = href;
				return /** @type {Response} */ ({
					json: async () => ({ href: 'https://upload.example/put' }),
				});
			}

			if (href === 'https://upload.example/put') {
				assert.equal(init?.method, 'PUT');
				return /** @type {Response} */ ({ ok: true });
			}

			throw new Error(`Unexpected fetch: ${href}`);
		};

		await upload('pictures/test.webp', Buffer.from('data'));

		assert.match(uploadPath ?? '', /aromachef\/pictures\/test\.webp/);
	});

	test('download возвращает contentType и file', async () => {
		globalThis.fetch = async (url) => {
			const href = String(url);

			if (href.includes('/resources/download?')) {
				return /** @type {Response} */ ({
					json: async () => ({ href: 'https://download.example/get' }),
				});
			}

			if (href === 'https://download.example/get') {
				return /** @type {Response} */ ({
					arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer,
				});
			}

			throw new Error(`Unexpected fetch: ${href}`);
		};

		const result = await download('pictures/test.webp');

		assert.equal(result.contentType, 'image/webp');
		assert.equal(result.file.byteLength, 3);
	});
});
