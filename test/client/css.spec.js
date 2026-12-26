import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { loadCssEntry } from '#core/client/lib/css.js';
import { buildAssetQuery } from '#core/common/lib/asset-version.js';
import { setSiteConfig } from '#core/common/lib/site-config.js';
import { setupDomFixture, teardownDomFixture } from '#core/test-helpers/dom-fixture.js';

describe('Клиент/css', () => {
	afterEach(teardownDomFixture);

	test('loadCssEntry добавляет prod bundle link', () => {
		const window = setupDomFixture();

		// `isDev` берётся из окружения (см. setSiteConfig) — прод-ветка без DEV.
		delete process.env.DEV;
		setSiteConfig({ version: { CSS: 3, JS: 1 } });
		loadCssEntry('admin');

		const linkElement = window.document.head.querySelector(`link[href="/bundles/admin.css${buildAssetQuery(3)}"]`);
		assert.ok(linkElement);
	});
});
