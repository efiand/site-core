/// <reference path="../../types/index.d.ts" />

import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { PRIVATE_NO_STORE } from '#core/common/constants/cache-control.js';
import { setSiteConfig } from '#core/common/lib/site-config.js';
import { jwt } from '#core/server/lib/jwt.js';
import { resetPageCache } from '#core/server/lib/pages-cache.js';
import {
	createStandardRouteDispatcher,
	resolvePathnamePrefix,
	resolveRoute,
	resolveRouteKey,
} from '#core/server/lib/route-dispatcher.js';

/** @type {(method: string, pathname: string, cookie?: string) => { getBody: () => string; req: RouteRequest; res: RouteResponse; waitEnd: () => Promise<void> }} */
function createMockResponse(method, pathname, cookie = '') {
	/** @type {string} */
	let body = '';
	/** @type {Record<string, string>} */
	const headers = {};

	const res = /** @type {RouteResponse} */ (
		/** @type {unknown} */ ({
			end(chunk = '') {
				body += chunk;
			},
			getHeader(/** @type {string} */ name) {
				return headers[name.toLowerCase()];
			},
			req: /** @type {RouteRequest} */ ({ headers: cookie ? { cookie } : {}, method, url: pathname }),
			setHeader(/** @type {string} */ name, /** @type {string | number | readonly string[]} */ value) {
				headers[name.toLowerCase()] = String(value);
			},
			statusCode: 200,
		})
	);

	return {
		getBody: () => body,
		req: res.req,
		res,
		waitEnd: async () => {},
	};
}

describe('Сервер/Маршрутизация', () => {
	const previousSecret = process.env.AUTH_SECRET;

	beforeEach(() => {
		process.env.AUTH_SECRET = 'route-test-secret';
	});

	afterEach(() => {
		process.env.AUTH_SECRET = previousSecret;
		resetPageCache();
		setSiteConfig({ yandexMetrikaId: 0 });
	});

	test('resolveRouteKey для статических и динамических маршрутов', () => {
		assert.deepStrictEqual(resolveRouteKey('/order'), { id: Number.NaN, routeKey: '/order' });
		assert.deepStrictEqual(resolveRouteKey('/recipes/42'), { id: 42, routeKey: '/recipes/:id' });
		assert.deepStrictEqual(resolveRouteKey('/api/pages/7'), { id: 7, routeKey: '/api/pages/:id' });
	});

	test('resolveRouteKey для admin маршрутов', () => {
		assert.deepStrictEqual(resolveRouteKey('/admin/recipes/42'), { id: 42, routeKey: '/admin/recipes/:id' });
		assert.deepStrictEqual(resolveRouteKey('/admin/auth'), { id: Number.NaN, routeKey: '/admin/auth' });
	});

	test('resolveRoute матчит точные ключи, именованные параметры и fallback', () => {
		/** @type {Record<string, Route>} */
		const routes = {
			'/order': { GET: async () => ({ template: 'order' }) },
			'/poem/:slug': { GET: async () => ({ template: 'poem' }) },
			'/recipes/:id': { GET: async () => ({ template: 'recipes' }) },
		};

		assert.deepStrictEqual(resolveRoute('/order', routes), { id: Number.NaN, params: {}, routeKey: '/order' });
		assert.deepStrictEqual(resolveRoute('/poem/dlinny-vecher', routes), {
			id: Number.NaN,
			params: { slug: 'dlinny-vecher' },
			routeKey: '/poem/:slug',
		});
		assert.deepStrictEqual(resolveRoute('/recipes/42', routes), { id: 42, params: {}, routeKey: '/recipes/:id' });
		assert.deepStrictEqual(resolveRoute('/unknown/1', routes), { id: 1, params: {}, routeKey: '/unknown/:id' });
	});

	test('createStandardRouteDispatcher передаёт именованные параметры в обработчик', async () => {
		/** @type {string[]} */
		const seenSlugs = [];

		setSiteConfig({
			routes: {
				'/poem/:slug': {
					GET: async (params) => {
						const slug = /** @type {string} */ (params.slug);

						seenSlugs.push(slug);

						return { template: `slug:${slug}` };
					},
				},
			},
			yandexMetrikaId: 0,
		});

		const dispatch = createStandardRouteDispatcher({
			isQuiet: true,
			renderErrorPage: (code) => `error ${code}`,
			renderPage: async (page) => page.pageTemplate ?? '',
		});

		const { getBody, req, res, waitEnd } = createMockResponse('GET', '/poem/dlinny-vecher');
		await dispatch(req, res);
		await waitEnd();

		assert.equal(res.statusCode, 200);
		assert.equal(getBody(), 'slug:dlinny-vecher');
		assert.deepStrictEqual(seenSlugs, ['dlinny-vecher']);
	});

	test('resolvePathnamePrefix снимает префикс зеркала', () => {
		assert.deepStrictEqual(resolvePathnamePrefix('/manuscript', '/manuscript'), {
			isPrefixed: true,
			pathname: '/',
		});
		assert.deepStrictEqual(resolvePathnamePrefix('/manuscript', '/manuscript/poem/1'), {
			isPrefixed: true,
			pathname: '/poem/1',
		});
		assert.deepStrictEqual(resolvePathnamePrefix('/manuscript', '/poem/1'), {
			isPrefixed: false,
			pathname: '/poem/1',
		});
	});

	test('createStandardRouteDispatcher редиректит неавторизованных с /admin/*', async () => {
		setSiteConfig({
			routes: {
				'/admin/recipes': {
					GET: async () => ({ template: 'admin' }),
				},
			},
			yandexMetrikaId: 0,
		});

		const dispatch = createStandardRouteDispatcher({
			isJwtAuth: true,
			isQuiet: true,
			renderErrorPage: (code) => `error ${code}`,
			renderPage: async (page) => page.pageTemplate ?? '',
		});

		const { req, res, waitEnd } = createMockResponse('GET', '/admin/recipes');
		await dispatch(req, res);
		await waitEnd();

		assert.equal(res.statusCode, 302);
		assert.equal(res.getHeader('Location'), '/admin/auth');
		assert.equal(res.getHeader('Cache-Control'), PRIVATE_NO_STORE);
	});

	test('createStandardRouteDispatcher помечает персональный HTML как private, no-store', async () => {
		setSiteConfig({
			routes: {
				'/admin': { GET: async () => ({ template: 'admin' }) },
				'/structure': { GET: async () => ({ template: 'structure' }) },
			},
			yandexMetrikaId: 0,
		});

		/** @type {CreateStandardRouteDispatcherOptions} */
		const dispatcherOptions = {
			isJwtAuth: true,
			isQuiet: true,
			renderErrorPage: (code) => `error ${code}`,
			renderPage: async (page) => page.pageTemplate ?? '',
		};

		// Авторизованный рендер публичного пути.
		const token = jwt.sign({ sub: 'admin' }, process.env.AUTH_SECRET ?? '', { expiresIn: '1h' });
		const authorized = createMockResponse('GET', '/structure', `authToken=${token}`);
		await createStandardRouteDispatcher(dispatcherOptions)(authorized.req, authorized.res);
		await authorized.waitEnd();

		// Рендер админки без авторизации — путь сам по себе персональный.
		const admin = createMockResponse('GET', '/admin');
		await createStandardRouteDispatcher({ ...dispatcherOptions, requireAuthForPath: () => false })(
			admin.req,
			admin.res,
		);
		await admin.waitEnd();

		assert.equal(authorized.res.getHeader('Cache-Control'), PRIVATE_NO_STORE);
		assert.equal(admin.res.getHeader('Cache-Control'), PRIVATE_NO_STORE);
	});

	test('createStandardRouteDispatcher не трогает Cache-Control публичной страницы', async () => {
		setSiteConfig({
			routes: {
				'/structure': { GET: async () => ({ template: 'structure' }) },
			},
			yandexMetrikaId: 0,
		});

		const dispatch = createStandardRouteDispatcher({
			isJwtAuth: true,
			isQuiet: true,
			renderErrorPage: (code) => `error ${code}`,
			renderPage: async (page) => page.pageTemplate ?? '',
		});

		const { req, res, waitEnd } = createMockResponse('GET', '/structure');
		await dispatch(req, res);
		await waitEnd();

		assert.equal(res.statusCode, 200);
		assert.equal(res.getHeader('Cache-Control'), undefined);
	});

	test('createStandardRouteDispatcher отдаёт redirect из route handler', async () => {
		setSiteConfig({
			routes: {
				'/login': {
					GET: async () => ({ redirect: '/admin', statusCode: 302, template: '' }),
				},
			},
			yandexMetrikaId: 0,
		});

		const dispatch = createStandardRouteDispatcher({
			isQuiet: true,
			renderErrorPage: (code) => `error ${code}`,
			renderPage: async (page) => page.pageTemplate ?? '',
		});

		const { req, res, waitEnd } = createMockResponse('GET', '/login');
		await dispatch(req, res);
		await waitEnd();

		assert.equal(res.statusCode, 302);
		assert.equal(res.getHeader('Location'), '/admin');
	});

	test('createStandardRouteDispatcher использует pages cache', async () => {
		/** @type {number} */
		let callCount = 0;

		setSiteConfig({
			routes: {
				'/structure': {
					GET: async () => {
						callCount += 1;
						return { template: `hit-${callCount}` };
					},
				},
			},
			yandexMetrikaId: 0,
		});

		const dispatch = createStandardRouteDispatcher({
			hasPagesCache: true,
			isQuiet: true,
			renderErrorPage: (code) => `error ${code}`,
			renderPage: async (page) => page.pageTemplate ?? '',
		});

		const first = createMockResponse('GET', '/structure');
		await dispatch(first.req, first.res);
		await first.waitEnd();

		const second = createMockResponse('GET', '/structure');
		await dispatch(second.req, second.res);
		await second.waitEnd();

		assert.equal(callCount, 1);
		assert.equal(first.getBody(), 'hit-1');
		assert.equal(second.getBody(), 'hit-1');
	});
});
