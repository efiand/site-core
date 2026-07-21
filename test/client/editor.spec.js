// @ts-nocheck
import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { Window } from 'happy-dom';
import { createEditorInit } from '#core/client/components/editor.js';
import { buildAssetQuery } from '#core/common/lib/asset-version.js';
import { setSiteConfig } from '#core/common/lib/site-config.js';

describe('Клиент/editor', () => {
	afterEach(() => {
		delete globalThis.window;
		delete globalThis.document;
		setSiteConfig({ editorContentCssDev: '', editorContentCssProd: '', isDev: false, version: { CSS: 0, JS: 0 } });
	});

	test('createEditorInit добавляет h2 для data-article и резолвит prod content_css', async () => {
		const window = new Window();
		globalThis.window = window;
		globalThis.document = window.document;

		setSiteConfig({
			editorContentCssProd: '/bundles/main.css',
			isDev: false,
			version: { CSS: 5, JS: 1 },
		});

		/** @type {import('tinymce').RawEditorOptions | undefined} */
		let initOptions;
		window.tinymce = {
			init(options) {
				initOptions = options;
			},
		};

		const initEditor = createEditorInit({ validElements: 'p' });
		const target = window.document.createElement('textarea');
		target.dataset.article = '';

		await initEditor(target);

		assert.match(String(initOptions?.valid_elements), /,h2/);
		assert.equal(initOptions?.content_css, `/bundles/main.css${buildAssetQuery(5)}`);
	});
});
