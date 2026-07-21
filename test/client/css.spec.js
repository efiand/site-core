// @ts-nocheck
import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { Window } from 'happy-dom';
import { loadCssEntry } from '#core/client/lib/css.js';
import { setSiteConfig } from '#core/common/lib/site-config.js';

describe('Клиент/css', () => {
	afterEach(() => {
		delete globalThis.window;
		delete globalThis.document;
	});

	test('loadCssEntry добавляет prod bundle link', () => {
		const window = new Window();
		globalThis.window = window;
		globalThis.document = window.document;

		setSiteConfig({ isDev: false, version: { CSS: 3, JS: 1 } });
		loadCssEntry('admin');

		const linkElement = window.document.head.querySelector('link[href="/bundles/admin.css?v=3&core=1.7.0"]');
		assert.ok(linkElement);
	});
});
