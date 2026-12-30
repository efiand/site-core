/// <reference path="../../types/index.d.ts" />

import { loadScript } from '#core/client/lib/load-script.js';
import { getSiteConfig } from '#core/common/lib/site-config.js';

const YANDEX_METRIKA_DEFAULT_DELAY_MS = 3000;
const YANDEX_METRIKA_MODE_BASIC = 'basic';
const YANDEX_METRIKA_MODE_FULL = 'full';
const YANDEX_METRIKA_TAG_URL = 'https://mc.yandex.ru/metrika/tag.js';

/** @type {() => void} */
function cancelMetrikaInitTimeout() {
	const timeoutId = window.__metrikaInitTimeoutId;

	if (timeoutId) {
		window.clearTimeout(timeoutId);
		window.__metrikaInitTimeoutId = 0;
	}
}

/** @type {(counterId?: number) => void} */
function downgradeMetrikaToBasic(counterId = getSiteConfig().yandexMetrikaId) {
	if (!counterId) {
		return;
	}

	if (window.__metrikaInitialized && window.__metrikaMode === YANDEX_METRIKA_MODE_BASIC) {
		return;
	}

	if (window.__metrikaInitialized && window.__metrikaMode === YANDEX_METRIKA_MODE_FULL) {
		if (setMetrikaRuntimeMode(counterId, YANDEX_METRIKA_MODE_BASIC)) {
			return;
		}
	}

	reloadMetrika({ counterId, delayMs: 0, mode: YANDEX_METRIKA_MODE_BASIC });
}

/** @type {() => void} */
function ensureYmStub() {
	/** @type {NonNullable<Window['ym']>} */
	const queueMetrikaCommand = function (...args) {
		const queue = queueMetrikaCommand.a || [];
		queue.push(args);
		queueMetrikaCommand.a = queue;
	};
	window.ym = window.ym || queueMetrikaCommand;
	window.ym.l = Date.now();
}

/** @type {(counterId: number) => void} */
function flushMetrikaHitsQueue(counterId) {
	window.__metrikaHitsQueue?.forEach(({ url, title }) => {
		window.ym?.(counterId, 'hit', url, { title });
	});
	window.__metrikaHitsQueue = [];
}

/** @type {(options?: YandexMetrikaInitOptions) => void} */
function initYandexMetrika({
	counterId = getSiteConfig().yandexMetrikaId,
	delayMs = YANDEX_METRIKA_DEFAULT_DELAY_MS,
	mode = YANDEX_METRIKA_MODE_BASIC,
} = {}) {
	if (!counterId) {
		return;
	}

	if (window.__metrikaInitialized) {
		if (window.__metrikaMode === mode) {
			return;
		}

		reloadMetrika({ counterId, delayMs, mode });
		return;
	}

	cancelMetrikaInitTimeout();
	window.__metrikaInitTimeoutId = window.setTimeout(() => {
		window.__metrikaInitTimeoutId = 0;
		runMetrikaInit({ counterId, mode });
	}, delayMs);
}

/** @type {(options?: YandexMetrikaReloadOptions) => void} */
function reloadMetrika({
	counterId = getSiteConfig().yandexMetrikaId,
	delayMs = 0,
	mode = YANDEX_METRIKA_MODE_BASIC,
} = {}) {
	if (!counterId) {
		return;
	}

	cancelMetrikaInitTimeout();

	if (window.__metrikaInitialized && typeof window.ym === 'function') {
		window.ym(counterId, 'destruct');
	}

	window.__metrikaInitialized = false;
	delete window.__metrikaMode;

	window.__metrikaInitTimeoutId = window.setTimeout(() => {
		window.__metrikaInitTimeoutId = 0;
		runMetrikaInit({ counterId, mode });
	}, delayMs);
}

/** @type {(mode: YandexMetrikaMode) => { accurateTrackBounce: boolean; clickmap: boolean; trackLinks: boolean; webvisor: boolean }} */
function resolveMetrikaInitOptions(mode) {
	if (mode === YANDEX_METRIKA_MODE_FULL) {
		return {
			accurateTrackBounce: true,
			clickmap: true,
			trackLinks: true,
			webvisor: true,
		};
	}

	return {
		accurateTrackBounce: true,
		clickmap: false,
		trackLinks: true,
		webvisor: false,
	};
}

/** @type {(options: { counterId: number; mode: YandexMetrikaMode }) => void} */
function runMetrikaInit({ counterId, mode }) {
	ensureYmStub();
	void loadScript(YANDEX_METRIKA_TAG_URL, { async: true, defer: false });
	window.ym?.(counterId, 'init', resolveMetrikaInitOptions(mode));
	window.__metrikaInitialized = true;
	window.__metrikaMode = mode;
	flushMetrikaHitsQueue(counterId);
}

/** @type {(counterId: number, mode: YandexMetrikaMode) => boolean} */
function setMetrikaRuntimeMode(counterId, mode) {
	if (typeof window.ym !== 'function') {
		return false;
	}

	const isFull = mode === YANDEX_METRIKA_MODE_FULL;

	window.ym(counterId, 'clickmap', isFull);
	window.ym(counterId, 'webvisor', isFull);
	window.__metrikaMode = mode;

	return true;
}

/** @type {(url: string, title: string, counterId?: number) => void} */
function trackPageView(url, title, counterId = getSiteConfig().yandexMetrikaId) {
	if (!counterId) {
		return;
	}

	if (typeof window.ym !== 'function') {
		window.__metrikaHitsQueue = window.__metrikaHitsQueue || [];
		window.__metrikaHitsQueue.push({ title, url });
		return;
	}

	window.ym(counterId, 'hit', url, {
		referer: document.referrer,
		title,
	});
}

/** @type {(counterId?: number) => void} */
function upgradeMetrikaToFull(counterId = getSiteConfig().yandexMetrikaId) {
	if (!counterId) {
		return;
	}

	if (window.__metrikaInitialized && window.__metrikaMode === YANDEX_METRIKA_MODE_FULL) {
		return;
	}

	if (window.__metrikaInitialized && window.__metrikaMode === YANDEX_METRIKA_MODE_BASIC) {
		if (setMetrikaRuntimeMode(counterId, YANDEX_METRIKA_MODE_FULL)) {
			return;
		}
	}

	reloadMetrika({ counterId, delayMs: 0, mode: YANDEX_METRIKA_MODE_FULL });
}

export {
	YANDEX_METRIKA_MODE_BASIC,
	YANDEX_METRIKA_MODE_FULL,
	downgradeMetrikaToBasic,
	initYandexMetrika,
	trackPageView,
	upgradeMetrikaToFull,
};
