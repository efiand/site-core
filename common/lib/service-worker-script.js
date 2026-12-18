import { SITE_CORE_VERSION } from '../generated/site-core-version.js';

/**
 * Источник `/sw.js` хоста — записывается на статической сборке (`site-core-build`).
 * Cache-first для статики, stale-while-revalidate для HTML — офлайн-чтение
 * посещённых страниц; имя кэша привязано к версии core (смена версии сбрасывает кэш).
 *
 * @type {(options?: { cacheName?: string }) => string}
 */
function renderServiceWorkerScript({ cacheName = `site-core-${SITE_CORE_VERSION}` } = {}) {
	return /* js */ `const CACHE_NAME = '${cacheName}';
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

function isStaticAsset(url) {
	if (STATIC_PATH_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) {
		return true;
	}

	return STATIC_FILE_EXTENSIONS.some((extension) => url.pathname.endsWith(extension));
}

async function cacheFirst(request) {
	const cache = await caches.open(CACHE_NAME);
	const cached = await cache.match(request);

	if (cached) {
		return cached;
	}

	const response = await fetch(request);

	if (response.ok) {
		cache.put(request, response.clone());
	}

	return response;
}

async function staleWhileRevalidate(request) {
	const cache = await caches.open(CACHE_NAME);
	const cached = await cache.match(request);
	const revalidation = fetch(request)
		.then((response) => {
			if (response.ok) {
				cache.put(request, response.clone());
			}

			return response;
		})
		.catch(() => cached);

	return cached || revalidation;
}`;
}

export { renderServiceWorkerScript };
