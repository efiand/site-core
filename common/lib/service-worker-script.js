import { NON_CACHEABLE_DIRECTIVE_PATTERN } from '#core/common/constants/cache-control.js';
import { SITE_CORE_VERSION } from '#core/common/generated/site-core-version.js';

/**
 * Источник `/sw.js` хоста — записывается на статической сборке (`site-core-build`).
 * Cache-first для статики, stale-while-revalidate для HTML — офлайн-чтение
 * посещённых страниц; имя кэша привязано к версии core (смена версии сбрасывает кэш).
 * Ответы с некэшируемыми директивами (`private`/`no-store` — персональный HTML
 * из route-dispatcher) не сохраняются, не отдаются из кэша и вытесняют ранее
 * сохранённый снимок того же адреса.
 *
 * @type {(options?: { cacheName?: string }) => string}
 */
function renderServiceWorkerScript({ cacheName = `site-core-${SITE_CORE_VERSION}` } = {}) {
	return /* js */ `const CACHE_NAME = '${cacheName}';
const NON_CACHEABLE_DIRECTIVE_PATTERN = ${NON_CACHEABLE_DIRECTIVE_PATTERN};
const STATIC_PATH_PREFIXES = ['/bundles/', '/fonts/', '/images/'];
const STATIC_FILE_EXTENSIONS = [
	'.css', '.ico', '.jpeg', '.jpg', '.js', '.json', '.png', '.svg', '.ttf', '.otf', '.webmanifest', '.webp', '.woff',
	'.woff2',
];

self.addEventListener('install', () => {
	self.skipWaiting();
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) => keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
			.then((cleanups) => Promise.all(cleanups))
			.then(() => self.clients.claim()),
	);
});

self.addEventListener('fetch', (event) => {
	const { request } = event;

	if (request.method !== 'GET') {
		return;
	}

	const url = new URL(request.url);

	if (url.origin !== self.location.origin) {
		return;
	}

	const acceptsHtml = (request.headers.get('accept') || '').includes('text/html');

	if (request.mode === 'navigate' || acceptsHtml) {
		event.respondWith(staleWhileRevalidate(request));
		return;
	}

	if (isStaticAsset(url)) {
		event.respondWith(cacheFirst(request));
	}
});

function isCacheableResponse(response) {
	return !NON_CACHEABLE_DIRECTIVE_PATTERN.test(response.headers.get('cache-control') || '');
}

function isStaticAsset(url) {
	if (STATIC_PATH_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) {
		return true;
	}

	return STATIC_FILE_EXTENSIONS.some((extension) => url.pathname.endsWith(extension));
}

function isStorableResponse(response) {
	// Redirected-ответ Cache API отвергает своим TypeError — такие не пробуем сохранить.
	return response.ok && !response.redirected && isCacheableResponse(response);
}

async function readCached(cache, request) {
	const cached = await cache.match(request);

	// Записи до появления фильтра (старый скрипт того же релиза) снимаем сразу.
	if (cached && !isCacheableResponse(cached)) {
		await cache.delete(request);
		return null;
	}

	return cached;
}

async function cacheFirst(request) {
	const cache = await caches.open(CACHE_NAME);
	const cached = await readCached(cache, request);

	if (cached) {
		return cached;
	}

	const response = await fetch(request);

	if (isStorableResponse(response)) {
		cache.put(request, response.clone());
	}

	return response;
}

async function staleWhileRevalidate(request) {
	const cache = await caches.open(CACHE_NAME);
	const cached = await readCached(cache, request);
	const revalidation = fetch(request)
		.then(async (response) => {
			if (isStorableResponse(response)) {
				await cache.put(request, response.clone());
			} else {
				// Адрес стал приватным (вход в аккаунт) — прежний гостевой снимок больше не отдаём.
				await cache.delete(request);
			}

			return response;
		})
		.catch(() => cached);

	return cached || revalidation;
}`;
}

export { renderServiceWorkerScript };
