import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { getSiteConfig, setSiteConfig } from '#core/common/lib/site-config.js';

describe('Общее/site-config', () => {
	beforeEach(() => {
		setSiteConfig({ projectTitle: 'example' });
	});

	afterEach(() => {
		setSiteConfig({ projectTitle: '' });
	});

	test('getSiteConfig возвращает текущее состояние', () => {
		assert.strictEqual(getSiteConfig().projectTitle, 'example');
	});

	test('setSiteConfig подмешивает частичное состояние', () => {
		setSiteConfig({ projectTitle: 'host' });
		assert.strictEqual(getSiteConfig().projectTitle, 'host');
	});
});

describe('Общее/site-config/Страницы', () => {
	afterEach(() => {
		delete process.env.DEV;
		delete process.env.DEV_PORT;
		delete process.env.PORT;
		delete process.env.PREVIEW;
		setSiteConfig({
			author: '',
			baseHost: '',
			prebuildPublicPages: true,
			privacyRevisionDate: '',
			pubDate: '',
			publicPages: [],
			routes: {},
			yandexMetrikaId: 0,
		});
	});

	test('Берёт PORT из env и формирует host', () => {
		process.env.PORT = '5100';
		setSiteConfig({ routes: {} });

		const { host, port } = getSiteConfig();
		assert.equal(port, 5100);
		assert.equal(host, 'http://localhost:5100');
	});

	test('В dev берёт DEV_PORT', () => {
		process.env.DEV = '1';
		process.env.DEV_PORT = '3104';
		process.env.PORT = '5100';
		setSiteConfig({ routes: {} });

		assert.equal(getSiteConfig().port, 3104);
		assert.equal(getSiteConfig().host, 'http://localhost:3104');
	});

	test('В dev без DEV_PORT использует PORT', () => {
		process.env.DEV = '1';
		process.env.PORT = '5100';
		setSiteConfig({ routes: {} });

		assert.equal(getSiteConfig().port, 5100);
	});

	test('В preview берёт PORT, а не DEV_PORT', () => {
		process.env.DEV = '1';
		process.env.PREVIEW = '1';
		process.env.DEV_PORT = '3104';
		process.env.PORT = '4104';
		setSiteConfig({ routes: {} });

		assert.equal(getSiteConfig().port, 4104);
		assert.equal(getSiteConfig().host, 'http://localhost:4104');
	});

	test('port 0, если PORT в env не задан', () => {
		delete process.env.PORT;
		setSiteConfig({ routes: {} });

		assert.equal(getSiteConfig().port, 0);
		assert.equal(getSiteConfig().host, '');
	});

	test('Сохраняет routes в конфиге на сервере', () => {
		const routes = { '/': {}, '/order': {} };
		setSiteConfig({ routes });

		assert.deepStrictEqual(getSiteConfig().routes, routes);
	});

	test('Формирует baseUrl из baseHost с https', () => {
		setSiteConfig({ baseHost: 'example.org' });
		assert.equal(getSiteConfig().baseHost, 'example.org');
		assert.equal(getSiteConfig().baseUrl, 'https://example.org');
	});

	test('isDev синхронизируется из DEV в setSiteConfig', () => {
		delete process.env.DEV;
		setSiteConfig({});
		assert.equal(getSiteConfig().isDev, false);

		process.env.DEV = '1';
		setSiteConfig({});
		assert.equal(getSiteConfig().isDev, true);
	});

	test('isDev false в preview, даже если задан DEV', () => {
		process.env.DEV = '1';
		process.env.PREVIEW = '1';
		setSiteConfig({});

		assert.equal(getSiteConfig().isDev, false);
	});

	test('yandexMetrikaId обнуляется в dev', () => {
		delete process.env.DEV;
		setSiteConfig({ yandexMetrikaId: 102299682 });
		assert.equal(getSiteConfig().yandexMetrikaId, 102299682);

		process.env.DEV = '1';
		setSiteConfig({ yandexMetrikaId: 102299682 });
		assert.equal(getSiteConfig().yandexMetrikaId, 0);
	});

	test('yandexMetrikaId сохраняется в preview', () => {
		process.env.PREVIEW = '1';
		setSiteConfig({ yandexMetrikaId: 102299682 });

		assert.equal(getSiteConfig().yandexMetrikaId, 102299682);
	});

	test('author и pubDate по умолчанию пустые', () => {
		assert.equal(getSiteConfig().author, '');
		assert.equal(getSiteConfig().pubDate, '');
	});

	test('Подмешивает author и pubDate из configure-site', () => {
		setSiteConfig({ author: 'Автор', pubDate: '2026-06-14T00:00:00.000Z' });

		assert.equal(getSiteConfig().author, 'Автор');
		assert.equal(getSiteConfig().pubDate, '2026-06-14T00:00:00.000Z');
	});

	test('Объединяет publicPages без дублей', () => {
		setSiteConfig({ publicPages: ['/', '/order'] });
		setSiteConfig({ publicPages: ['/order', '/portfolio'] });

		assert.deepStrictEqual(getSiteConfig().publicPages, new Set(['/', '/order', '/portfolio']));
	});

	test('Выводит publicPages из routes', () => {
		setSiteConfig({
			routes: {
				'/': {},
				'/__/404': {},
				'/__/update': {},
				'/order': {},
				'/portfolio': {},
				'/privacy': {},
				'/sitemap.xml': {},
			},
		});

		assert.deepStrictEqual(getSiteConfig().publicPages, new Set(['/', '/order', '/portfolio', '/privacy']));
		assert.deepStrictEqual(
			getSiteConfig().staticPages,
			new Set(['/', '/order', '/portfolio', '/privacy', '/__/404', '/__/update']),
		);
	});

	test('Подмешивает publicPages после routes', () => {
		setSiteConfig({ routes: { '/': {}, '/order': {} } });
		setSiteConfig({ publicPages: ['/extra'] });

		assert.deepStrictEqual(getSiteConfig().publicPages, new Set(['/', '/order', '/extra']));
	});

	test('staticPages из publicPages без служебных routes', () => {
		setSiteConfig({ publicPages: ['/', '/privacy'] });

		assert.deepStrictEqual(getSiteConfig().staticPages, new Set(['/', '/privacy']));
	});

	test('Добавляет служебные страницы, если есть в routes', () => {
		setSiteConfig({
			publicPages: ['/', '/privacy'],
			routes: {
				'/': {},
				'/__/404': {},
				'/privacy': {},
			},
		});

		assert.deepStrictEqual(getSiteConfig().staticPages, new Set(['/', '/privacy', '/__/404']));
		assert.deepStrictEqual(getSiteConfig().buildPages, new Set(['/', '/privacy', '/__/404', '/sitemap.xml']));
	});

	test('staticPages — копия publicPages', () => {
		setSiteConfig({
			routes: {
				'/': {},
				'/__/404': {},
				'/__/update': {},
				'/order': {},
			},
		});

		const { publicPages, staticPages } = getSiteConfig();

		assert.deepStrictEqual(staticPages, new Set(['/', '/order', '/__/404', '/__/update']));
		assert.notStrictEqual(staticPages, publicPages);

		publicPages.add('/extra');
		assert.deepStrictEqual(staticPages, new Set(['/', '/order', '/__/404', '/__/update']));
	});

	test('buildPages из staticPages и sitemap', () => {
		setSiteConfig({
			routes: {
				'/': {},
				'/__/404': {},
				'/__/update': {},
				'/privacy': {},
			},
		});

		assert.deepStrictEqual(
			getSiteConfig().buildPages,
			new Set(['/', '/privacy', '/__/404', '/__/update', '/sitemap.xml']),
		);
	});

	test('prebuildPublicPages: false — только служебные страницы в buildPages', () => {
		setSiteConfig({
			prebuildPublicPages: false,
			routes: {
				'/': {},
				'/__/404': {},
				'/__/update': {},
				'/about': {},
				'/sitemap.xml': {},
			},
		});

		assert.deepStrictEqual(getSiteConfig().staticPages, new Set(['/__/404', '/__/update']));
		assert.deepStrictEqual(getSiteConfig().buildPages, new Set(['/__/404', '/__/update']));
		assert.deepStrictEqual(getSiteConfig().publicPages, new Set(['/', '/about']));
	});

	test('Добавляет /404.html при наличии route', () => {
		setSiteConfig({
			routes: {
				'/': {},
				'/404.html': {},
				'/sitemap.xml': {},
			},
		});

		assert.deepStrictEqual(getSiteConfig().publicPages, new Set(['/']));
		assert.deepStrictEqual(getSiteConfig().staticPages, new Set(['/', '/404.html']));
		assert.deepStrictEqual(getSiteConfig().buildPages, new Set(['/', '/404.html', '/sitemap.xml']));
	});
});
