/// <reference path="../../types/index.d.ts" />

import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import {
	YANDEX_METRIKA_MODE_BASIC,
	YANDEX_METRIKA_MODE_FULL,
	downgradeMetrikaToBasic,
	initYandexMetrika,
	trackPageView,
	upgradeMetrikaToFull,
} from '#core/client/lib/init-yandex-metrika.js';
import { getSiteConfig, setSiteConfig } from '#core/common/lib/site-config.js';
import { setupDomFixture, teardownDomFixture } from '#core/test-helpers/dom-fixture.js';
import { installVirtualClock } from '#core/test-helpers/virtual-clock.js';

const COUNTER_ID = 99938263;

/** @type {unknown[][]} */
let ymCalls = [];

/** @type {VirtualClock | undefined} */
let virtualClock;

/** @type {(delayMs?: number) => Promise<void>} */
async function flushMetrikaInit(delayMs = 0) {
	virtualClock?.advance(delayMs);
	// `loadScript` отдаёт `Promise` — его микрозадачи доживают настоящим тиком.
	await new Promise((resolve) => setTimeout(resolve, 0));
}

/** @type {(method: string) => unknown[][]} */
function getYmCallsByMethod(method) {
	return ymCalls.filter((args) => args[1] === method);
}

/** @type {() => void} */
function installYmRecorder() {
	ymCalls = [];

	// Повторяет контракт заглушки Metrika: вызовы дублируются в `ym.a` (см. initYandexMetrika).
	/** @type {NonNullable<Window['ym']>} */
	const ymRecorder = Object.assign(
		/**
		 * @param {...unknown} args `ym(id, method, ...rest)`
		 * @returns {void}
		 */
		(...args) => {
			ymCalls.push(args);
			ymRecorder.a?.push(args);
		},
		{ a: /** @type {unknown[][]} */ ([]), l: 0 },
	);

	globalThis.window.ym = ymRecorder;
}

describe('Клиент/init-yandex-metrika', () => {
	beforeEach(() => {
		const window = setupDomFixture({
			settings: {
				disableJavaScriptFileLoading: true,
				handleDisabledFileLoadingAsSuccess: true,
			},
		});
		setSiteConfig({ yandexMetrikaId: COUNTER_ID });
		installYmRecorder();
		// Таймер окна идёт через виртуальные часы: порядок двух настоящих
		// таймеров плывёт от паузы между их постановками.
		virtualClock = installVirtualClock(window);
	});

	afterEach(() => {
		if (globalThis.window?.__metrikaInitTimeoutId) {
			globalThis.window.clearTimeout(globalThis.window.__metrikaInitTimeoutId);
		}

		delete process.env.DEV;
		teardownDomFixture();
		setSiteConfig({ yandexMetrikaId: 0 });
	});

	test('initYandexMetrika без id счётчика не загружает tag.js', () => {
		process.env.DEV = '1';
		setSiteConfig({ yandexMetrikaId: COUNTER_ID });

		initYandexMetrika({ delayMs: 0 });

		assert.equal(getSiteConfig().yandexMetrikaId, 0);
		assert.equal(globalThis.document.querySelectorAll('script[src*="mc.yandex.ru"]').length, 0);
		assert.equal(ymCalls.length, 0);
	});

	test('initYandexMetrika basic передаёт ограниченные опции', async () => {
		initYandexMetrika({ delayMs: 0, mode: YANDEX_METRIKA_MODE_BASIC });
		await flushMetrikaInit(0);

		const initCalls = getYmCallsByMethod('init');
		assert.equal(initCalls.length, 1);
		assert.deepEqual(initCalls[0][2], {
			accurateTrackBounce: true,
			clickmap: false,
			trackLinks: true,
			webvisor: false,
		});
		assert.equal(window.__metrikaMode, YANDEX_METRIKA_MODE_BASIC);
	});

	test('initYandexMetrika full передаёт полные опции', async () => {
		initYandexMetrika({ delayMs: 0, mode: YANDEX_METRIKA_MODE_FULL });
		await flushMetrikaInit(0);

		const initCalls = getYmCallsByMethod('init');
		assert.equal(initCalls.length, 1);
		assert.deepEqual(initCalls[0][2], {
			accurateTrackBounce: true,
			clickmap: true,
			trackLinks: true,
			webvisor: true,
		});
		assert.equal(window.__metrikaMode, YANDEX_METRIKA_MODE_FULL);
	});

	test('повторный init с тем же mode не дублирует init', async () => {
		initYandexMetrika({ delayMs: 0, mode: YANDEX_METRIKA_MODE_BASIC });
		await flushMetrikaInit(0);

		initYandexMetrika({ delayMs: 0, mode: YANDEX_METRIKA_MODE_BASIC });
		await flushMetrikaInit(0);

		assert.equal(getYmCallsByMethod('init').length, 1);
	});

	test('upgradeMetrikaToFull после basic включает clickmap и webvisor без destruct', async () => {
		initYandexMetrika({ delayMs: 0, mode: YANDEX_METRIKA_MODE_BASIC });
		await flushMetrikaInit(0);

		upgradeMetrikaToFull();
		await flushMetrikaInit(0);

		assert.equal(getYmCallsByMethod('destruct').length, 0);
		assert.equal(getYmCallsByMethod('init').length, 1);
		assert.equal(getYmCallsByMethod('clickmap').length, 1);
		assert.equal(getYmCallsByMethod('clickmap')[0][2], true);
		assert.equal(getYmCallsByMethod('webvisor').length, 1);
		assert.equal(getYmCallsByMethod('webvisor')[0][2], true);
		assert.equal(window.__metrikaMode, YANDEX_METRIKA_MODE_FULL);
	});

	test('downgradeMetrikaToBasic после full отключает clickmap и webvisor без destruct', async () => {
		initYandexMetrika({ delayMs: 0, mode: YANDEX_METRIKA_MODE_FULL });
		await flushMetrikaInit(0);

		downgradeMetrikaToBasic();
		await flushMetrikaInit(0);

		assert.equal(getYmCallsByMethod('destruct').length, 0);
		assert.equal(getYmCallsByMethod('init').length, 1);
		assert.equal(getYmCallsByMethod('clickmap').length, 1);
		assert.equal(getYmCallsByMethod('clickmap')[0][2], false);
		assert.equal(getYmCallsByMethod('webvisor').length, 1);
		assert.equal(getYmCallsByMethod('webvisor')[0][2], false);
		assert.equal(window.__metrikaMode, YANDEX_METRIKA_MODE_BASIC);
	});

	test('upgradeMetrikaToFull когда уже full — no-op', async () => {
		initYandexMetrika({ delayMs: 0, mode: YANDEX_METRIKA_MODE_FULL });
		await flushMetrikaInit(0);

		upgradeMetrikaToFull();
		await flushMetrikaInit(0);

		assert.equal(getYmCallsByMethod('destruct').length, 0);
		assert.equal(getYmCallsByMethod('init').length, 1);
	});

	test('delayMs откладывает init до истечения таймера', async () => {
		initYandexMetrika({ delayMs: 50, mode: YANDEX_METRIKA_MODE_BASIC });

		assert.deepEqual(virtualClock?.readPendingDelays(), [50]);
		assert.equal(getYmCallsByMethod('init').length, 0);

		await flushMetrikaInit(49);
		assert.equal(getYmCallsByMethod('init').length, 0);

		await flushMetrikaInit(1);
		assert.equal(getYmCallsByMethod('init').length, 1);
	});

	test('delayMs по умолчанию откладывает init', async () => {
		initYandexMetrika({ mode: YANDEX_METRIKA_MODE_BASIC });

		assert.deepEqual(virtualClock?.readPendingDelays(), [3000]);
		assert.equal(getYmCallsByMethod('init').length, 0);

		await flushMetrikaInit(3000);
		assert.equal(getYmCallsByMethod('init').length, 1);
	});

	test('trackPageView без id счётчика не ставит hit в очередь', () => {
		process.env.DEV = '1';
		setSiteConfig({ yandexMetrikaId: COUNTER_ID });

		trackPageView('https://example.com/', 'Example');

		assert.equal(globalThis.window.__metrikaHitsQueue, undefined);
	});

	test('trackPageView после init отправляет hit из очереди', async () => {
		trackPageView('https://example.com/', 'Example');

		initYandexMetrika({ delayMs: 0, mode: YANDEX_METRIKA_MODE_BASIC });
		await flushMetrikaInit(0);

		const hitCalls = ymCalls.filter((args) => args[1] === 'hit');
		assert.equal(hitCalls.length, 1);
		assert.equal(hitCalls[0][2], 'https://example.com/');
	});
});
