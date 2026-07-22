import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, afterEach, before, describe, mock, test } from 'node:test';
import { setSiteConfig } from '#core/common/lib/site-config.js';
import { buildStaticPages } from '../../tools/lib/build-static-pages.js';

describe('tools/build-static-pages', () => {
	/** @type {string} */
	let tempRoot;
	/** @type {string} */
	let previousCwd;

	before(() => {
		tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-build-static-'));
		previousCwd = process.cwd();
		process.chdir(tempRoot);
		fs.mkdirSync('app');
		fs.mkdirSync('public');
	});

	after(() => {
		process.chdir(previousCwd);
		fs.rmSync(tempRoot, { force: true, recursive: true });
	});

	afterEach(() => {
		mock.restoreAll();
		setSiteConfig({ routes: {} });
	});

	test('closeApp вызывается после успешной генерации', async () => {
		let isCloseAppCalled = false;

		const server = createMockServer();
		setSiteConfig({
			prebuildPublicPages: false,
			routes: { '/__/404': {} },
		});
		mock.method(globalThis, 'fetch', async () => ({ text: async () => '<html></html>' }));

		await buildStaticPages({
			closeApp: async (serverArg) => {
				isCloseAppCalled = true;
				assert.equal(serverArg, server);
			},
			createApp: () => server,
		});

		assert.equal(isCloseAppCalled, true);
		assert.equal(fs.existsSync('app/__/404/index.html'), true);
	});

	test('closeApp вызывается при ошибке fetch', async () => {
		let isCloseAppCalled = false;

		const server = createMockServer();
		setSiteConfig({
			prebuildPublicPages: false,
			routes: { '/__/update': {} },
		});
		mock.method(globalThis, 'fetch', async () => {
			throw new Error('fetch failed');
		});

		await assert.rejects(
			() =>
				buildStaticPages({
					closeApp: async () => {
						isCloseAppCalled = true;
					},
					createApp: () => server,
				}),
			/fetch failed/,
		);

		assert.equal(isCloseAppCalled, true);
	});
});

/** @returns {import('node:http').Server} */
function createMockServer() {
	return /** @type {import('node:http').Server} */ ({
		address: () => ({ port: 43123 }),
		listening: true,
	});
}
