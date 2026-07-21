import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { buildAssetQuery } from '#core/common/lib/asset-version.js';
import { setSiteConfig } from '#core/common/lib/site-config.js';
import { renderPageAssets } from '#core/common/templates/page-assets.js';

describe('Общее/Ассеты страницы', () => {
	beforeEach(() => {
		setSiteConfig({
			version: { CSS: 5, JS: 1 },
			yandexMetrikaId: 102299682,
		});
	});

	afterEach(() => {
		delete process.env.DEV;
		setSiteConfig({ yandexMetrikaId: 0 });
	});

	test('renderPageAssets в dev отдаёт importmap, reload и client entry', () => {
		process.env.DEV = '1';
		setSiteConfig({});

		const markup = renderPageAssets({ pathname: '/' });

		assert.match(markup, /href="\/client\/css\/main\.css"/);
		assert.match(markup, /type="importmap"/);
		assert.match(markup, /window\.DEV=1/);
		assert.match(markup, /EventSource\('\/dev\/watch'\)/);
		assert.match(markup, /src="\/client\/entries\/main\.js"/);
		assert.doesNotMatch(markup, /\/bundles\/main\.js/);
	});

	test('renderPageAssets в dev для admin подключает admin.css и admin entry', () => {
		process.env.DEV = '1';
		setSiteConfig({});

		const markup = renderPageAssets({ adminPathnamePrefix: '/admin', pathname: '/admin/recipe/1' });

		assert.match(markup, /href="\/client\/css\/admin\.css"/);
		assert.match(markup, /src="\/client\/entries\/admin\.js"/);
	});

	test('renderPageAssets в prod отдаёт versioned css и client entry', () => {
		const markup = renderPageAssets({ pathname: '/' });

		assert.match(markup, new RegExp(`/bundles/main\\.css${buildAssetQuery(5).replace('?', '\\?')}`));
		assert.match(markup, /\/bundles\/main\.js/);
		assert.doesNotMatch(markup, /window\.DEV/);
	});

	test('renderPageAssets в prod для admin подключает admin.css и admin.js', () => {
		const markup = renderPageAssets({ adminPathnamePrefix: '/admin', pathname: '/admin/main' });

		assert.match(markup, /\/bundles\/admin\.css/);
		assert.match(markup, /\/bundles\/admin\.js/);
	});

	test('renderPageAssets на служебных маршрутах в prod без client entry', () => {
		const markup = renderPageAssets({ pathname: '/__/404' });

		assert.match(markup, /\/bundles\/main\.css/);
		assert.doesNotMatch(markup, /\/bundles\/main\.js/);
	});
});
