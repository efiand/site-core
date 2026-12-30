import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { NON_CACHEABLE_DIRECTIVE_REGEXP, PRIVATE_NO_STORE } from '#core/common/constants/cache-control.js';
import { renderServiceWorkerScript } from '#core/common/lib/service-worker-script.js';

const ORIGIN = 'https://aromachef.test';

describe('Общее/service-worker-script', () => {
	test('скрипт использует общий паттерн некэшируемых директив', () => {
		assert.ok(renderServiceWorkerScript().includes(`= ${NON_CACHEABLE_DIRECTIVE_REGEXP};`));
	});

	test('HTML с private, no-store не сохраняется и каждый раз идёт в сеть', async () => {
		const { navigate, network, store } = createWorkerHarness([
			createResponse('admin-визит-1', PRIVATE_NO_STORE),
			createResponse('admin-визит-2', PRIVATE_NO_STORE),
		]);

		assert.equal(await navigate('/admin'), 'admin-визит-1');
		assert.equal(await navigate('/admin'), 'admin-визит-2');
		assert.equal(store.size, 0);
		assert.equal(network(), 2);
	});

	test('ответ прежней версии скрипта с no-store вытесняется из кеша', async () => {
		const { navigate, store } = createWorkerHarness([createResponse('blog-свежий')]);

		store.set(`${ORIGIN}/blog`, { body: 'залетевший-снапшот', cacheControl: PRIVATE_NO_STORE });

		assert.equal(await navigate('/blog'), 'blog-свежий');
		assert.equal(store.get(`${ORIGIN}/blog`)?.body, 'blog-свежий');
	});

	test('HTML без директивы остаётся stale-while-revalidate', async () => {
		const { navigate, network, store } = createWorkerHarness([createResponse('рецепт-1'), createResponse('рецепт-2')]);

		assert.equal(await navigate('/recipes/42'), 'рецепт-1');

		// Второй заход отдаёт кеш, обновление уходит в фон.
		assert.equal(await navigate('/recipes/42'), 'рецепт-1');
		await settle();

		assert.equal(network(), 2);
		assert.equal(store.get(`${ORIGIN}/recipes/42`)?.body, 'рецепт-2');
	});

	test('ответ из сети с no-store не кладётся и при фоновом обновлении', async () => {
		const { navigate, network, store } = createWorkerHarness([
			createResponse('рецепт-1'),
			createResponse('рецепт-2', PRIVATE_NO_STORE),
		]);

		assert.equal(await navigate('/recipes/42'), 'рецепт-1');
		await navigate('/recipes/42');
		await settle();

		assert.equal(network(), 2);
		assert.equal(store.size, 0);
	});

	test('статика с no-cache не кладётся в cache-first', async () => {
		const { asset, network, store } = createWorkerHarness([
			createResponse('main-1.css', 'no-cache'),
			createResponse('main-2.css', 'no-cache'),
		]);

		assert.equal(await asset('/bundles/main.css'), 'main-1.css');
		assert.equal(await asset('/bundles/main.css'), 'main-2.css');
		assert.equal(store.size, 0);
		assert.equal(network(), 2);
	});

	test('статика с max-age сохраняется и отдаётся из кеша', async () => {
		const { asset, network, store } = createWorkerHarness([createResponse('main.css')]);

		assert.equal(await asset('/bundles/main.css'), 'main.css');
		assert.equal(await asset('/bundles/main.css'), 'main.css');
		assert.equal(store.get(`${ORIGIN}/bundles/main.css`)?.body, 'main.css');
		assert.equal(network(), 1);
	});
});

/**
 * Запрос как в браузере: undici не принимает `navigate` в конструкторе,
 * поэтому режим подменяется геттером уже созданного запроса.
 *
 * @param {string} pathname
 * @param {RequestMode} mode
 * @param {string} [accept] заголовок `Accept`; без него — как у запроса за ресурсом
 */
function createRequest(pathname, mode, accept = '') {
	const request = new Request(`${ORIGIN}${pathname}`, {
		headers: accept ? { accept } : {},
		mode: mode === 'navigate' ? 'same-origin' : mode,
	});

	if (mode === 'navigate') {
		Object.defineProperty(request, 'mode', { value: mode });
	}

	return request;
}

/** @type {(body: string, cacheControl?: string) => Response} */
function createResponse(body, cacheControl = '') {
	return cacheControl ? new Response(body, { headers: { 'cache-control': cacheControl } }) : new Response(body);
}

/**
 * Прогон сгенерированного скрипта на настоящих `Request`/`Response`: заглушки нужны
 * только для `self` и `caches`, которых в Node нет. Ответы берутся по порядку.
 *
 * @param {Response[]} responses заготовленные ответы сети
 */
function createWorkerHarness(responses) {
	/** @type {Map<string, { body: string, cacheControl: string }>} */
	const store = new Map();
	/** @type {(event: { request: Request; respondWith: (response: Promise<Response>) => void }) => void} */
	let onFetch;
	let networkRequests = 0;

	const self = {
		// `FetchEvent` нет в `lib.dom` — форма события такая, какую читает скрипт.
		addEventListener: (/** @type {string} */ type, /** @type {(event: unknown) => void} */ listener) => {
			if (type === 'fetch') {
				onFetch = listener;
			}
		},
		clients: { claim: async () => {} },
		location: { origin: ORIGIN },
		skipWaiting: () => {},
	};

	const cache = {
		delete: async (/** @type {Request} */ { url }) => store.delete(url),
		// Как настоящий кеш: `match` отдаёт свежий объект, а не прочитанное тело.
		match: async (/** @type {Request} */ { url }) => {
			const entry = store.get(url);

			if (!entry) {
				return undefined;
			}

			/** @type {Record<string, string>} */
			const headers = entry.cacheControl ? { 'cache-control': entry.cacheControl } : {};

			return new Response(entry.body, { headers });
		},
		put: async (/** @type {Request} */ { url }, /** @type {Response} */ response) => {
			store.set(url, {
				body: await response.text(),
				cacheControl: response.headers.get('cache-control') ?? '',
			});
		},
	};

	const caches = { open: async () => cache };

	const fetchImpl = async () => {
		networkRequests += 1;
		const response = responses.shift();

		if (!response) {
			throw new Error('Заготовленный ответ закончился.');
		}

		return response;
	};

	new Function('self', 'caches', 'fetch', renderServiceWorkerScript({ cacheName: 'test-cache' }))(
		self,
		caches,
		fetchImpl,
	);

	/** @type {(request: Request) => Promise<string>} */
	async function respond(request) {
		if (!onFetch) {
			throw new Error('Скрипт не зарегистрировал обработчик fetch.');
		}

		/** @type {Promise<Response> | undefined} */
		let settled;

		onFetch({
			request,
			respondWith: (response) => {
				settled = response;
			},
		});

		const response = await settled;

		if (!response) {
			throw new Error('Worker не ответил на запрос.');
		}

		return response.text();
	}

	return {
		asset: (/** @type {string} */ pathname) => respond(createRequest(pathname, 'no-cors')),
		navigate: (/** @type {string} */ pathname) => respond(createRequest(pathname, 'navigate', 'text/html')),
		network: () => networkRequests,
		store,
	};
}

/** @type {() => Promise<void>} */
async function settle() {
	await new Promise((resolve) => {
		setTimeout(resolve, 0);
	});
}
