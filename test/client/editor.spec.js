/// <reference path="../../types/index.d.ts" />

import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createEditorInit } from '#core/client/components/editor.js';
import { buildAssetQuery } from '#core/common/lib/asset-version.js';
import { setSiteConfig } from '#core/common/lib/site-config.js';
import { setupDomFixture, teardownDomFixture } from '#core/test-helpers/dom-fixture.js';

describe('Клиент/editor', () => {
	afterEach(() => {
		teardownDomFixture();
		setSiteConfig({ editorContentCssDev: '', editorContentCssProd: '', version: { CSS: 0, JS: 0 } });
	});

	test('createEditorInit добавляет h2 для data-article и резолвит prod content_css', async () => {
		const window = setupDomFixture();

		// `isDev` setSiteConfig считает сам из окружения — прод-ветка без DEV.
		delete process.env.DEV;
		setSiteConfig({
			editorContentCssProd: '/bundles/main.css',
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
