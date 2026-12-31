/// <reference path="../../../types/index.d.ts" />

import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { initCookieConsent } from '#core/client/lib/cookie-consent/init.js';
import { readConsent } from '#core/client/lib/cookie-consent/storage.js';
import { COOKIE_CONSENT_COOKIE_NAME, COOKIE_CONSENT_VALUE_ACCEPTED } from '#core/common/constants/cookie-consent.js';
import { setSiteConfig } from '#core/common/lib/site-config.js';
import { setupDomFixture, teardownDomFixture } from '#core/test-helpers/dom-fixture.js';
import { installVirtualClock } from '#core/test-helpers/virtual-clock.js';

/** @type {Map<string, string>} */
let cookies = new Map();

/** @type {unknown[][]} */
let ymCalls = [];

/** @type {VirtualClock | undefined} */
let virtualClock;

/**
 * Клик по элементу страницы: `querySelector` отдаёт `Element`, у которого нет `click`.
 *
 * @type {(selector: string) => void} */
function clickDomElement(selector) {
	const element = globalThis.document.querySelector(selector);
	assert.ok(element instanceof HTMLElement);
	element.click();
}

/** @type {(delayMs?: number) => Promise<void>} */
async function flushMetrikaInit(delayMs = 0) {
	virtualClock?.advance(delayMs);
	// Резерв баннера и `Promise` загрузчика живут на настоящем тике очереди — даём им один.
	await new Promise((resolve) => setTimeout(resolve, 0));
}

/** @type {(method: string) => unknown[][]} */
function getYmCallsByMethod(method) {
	return ymCalls.filter((args) => args[1] === method);
}

/**
 * Опции инициализации счётчика — третий аргумент вызова `ym(id, 'init', options)`.
 *
 * @type {(callIndex?: number) => Record<string, unknown>} */
function getYmInitOptions(callIndex = 0) {
	const options = getYmCallsByMethod('init')[callIndex]?.[2];

	return /** @type {Record<string, unknown>} */ (options ?? {});
}

/** @type {(method: string) => unknown} */
function getYmLastCallValue(method) {
	const lastCall = getYmCallsByMethod(method).at(-1);
	assert.ok(lastCall);

	return lastCall[2];
}

/** @type {() => void} */
function installCookieMock() {
	Object.defineProperty(globalThis.document, 'cookie', {
		configurable: true,
		get() {
			return [...cookies.entries()].map(([name, value]) => `${name}=${value}`).join('; ');
		},
		set(/** @type {string} */ value) {
			const [pair, ...attributes] = value.split(';');
			const [name, cookieValue = ''] = pair.trim().split('=');
			const maxAgeAttribute = attributes.find((attribute) => attribute.trim().startsWith('max-age='));
			const maxAge = maxAgeAttribute ? Number(maxAgeAttribute.trim().slice('max-age='.length)) : undefined;

			if (!cookieValue || maxAge === 0) {
				cookies.delete(name);
				return;
			}

			cookies.set(name, cookieValue);
		},
	});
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

describe('Клиент/cookie-consent/init', () => {
	beforeEach(() => {
		cookies = new Map();
		const window = setupDomFixture({
			settings: {
				disableJavaScriptFileLoading: true,
				handleDisabledFileLoadingAsSuccess: true,
			},
		});
		globalThis.getComputedStyle = window.getComputedStyle.bind(window);
		installCookieMock();
		installYmRecorder();
		// Показ баннера и init счётчика идут через виртуальные часы: порядок двух
		// настоящих таймеров плывёт от паузы между их постановками.
		virtualClock = installVirtualClock(window);
		document.body.innerHTML = /* html */ `
			<div class="cookie-consent">
				<button type="button" data-cookie-consent-accept>Принять</button>
				<button type="button" data-cookie-consent-reject>Отклонить</button>
			</div>
			<button type="button" data-cookie-consent-settings hidden>Настройки cookie</button>
		`;
		setSiteConfig({ yandexMetrikaId: 99938263 });
	});

	afterEach(() => {
		/** @type {Partial<typeof globalThis>} */
		const scope = globalThis;

		if (globalThis.window?.__metrikaInitTimeoutId) {
			globalThis.window.clearTimeout(globalThis.window.__metrikaInitTimeoutId);
		}

		delete process.env.DEV;
		delete scope.getComputedStyle;
		teardownDomFixture();
		setSiteConfig({ yandexMetrikaId: 0 });
	});

	test('initCookieConsent без id счётчика не загружает tag.js', () => {
		process.env.DEV = '1';
		setSiteConfig({ yandexMetrikaId: 99938263 });

		initCookieConsent();

		assert.equal(globalThis.document.querySelectorAll('script[src*="mc.yandex.ru"]').length, 0);
	});

	test('first visit без consent инициализирует basic Metrika', async () => {
		initCookieConsent();

		assert.equal(getYmCallsByMethod('init').length, 0);

		await flushMetrikaInit(3000);

		assert.equal(globalThis.document.querySelectorAll('script[src*="mc.yandex.ru"]').length, 1);
		assert.equal(getYmCallsByMethod('init').length, 1);
		assert.equal(getYmInitOptions().webvisor, false);
	});

	test('accept расширяет Metrika до full', async () => {
		initCookieConsent();
		await flushMetrikaInit(3000);

		clickDomElement('[data-cookie-consent-accept]');
		await flushMetrikaInit(0);

		assert.equal(cookies.get(COOKIE_CONSENT_COOKIE_NAME), COOKIE_CONSENT_VALUE_ACCEPTED);
		assert.equal(document.querySelector('[data-cookie-consent-settings]')?.hasAttribute('hidden'), false);
		assert.equal(getYmCallsByMethod('destruct').length, 0);
		assert.equal(getYmCallsByMethod('init').length, 1);
		assert.equal(getYmCallsByMethod('clickmap').length, 1);
		assert.equal(getYmCallsByMethod('clickmap')[0][2], true);
		assert.equal(getYmCallsByMethod('webvisor').length, 1);
		assert.equal(getYmCallsByMethod('webvisor')[0][2], true);
		assert.equal(window.__metrikaMode, 'full');
	});

	test('showDelayMs откладывает показ баннера', async () => {
		document.body.innerHTML = /* html */ `
			<div class="cookie-consent" data-cookie-consent-show-delay="100" hidden>
				<button type="button" data-cookie-consent-accept>Принять</button>
				<button type="button" data-cookie-consent-reject>Отклонить</button>
			</div>
			<button type="button" data-cookie-consent-settings hidden>Настройки cookie</button>
		`;

		initCookieConsent();

		assert.ok(document.querySelector('.cookie-consent')?.hasAttribute('hidden'));

		await flushMetrikaInit(99);
		assert.ok(document.querySelector('.cookie-consent')?.hasAttribute('hidden'), 'до срока баннер скрыт');

		await flushMetrikaInit(1);
		assert.equal(document.querySelector('.cookie-consent')?.hasAttribute('hidden'), false);
	});

	test('reject при basic Metrika остаётся в basic без destruct', async () => {
		initCookieConsent();
		await flushMetrikaInit(3000);

		clickDomElement('[data-cookie-consent-reject]');
		await flushMetrikaInit(0);

		assert.equal(cookies.get(COOKIE_CONSENT_COOKIE_NAME), 'rejected');
		assert.equal(getYmCallsByMethod('destruct').length, 0);
		assert.equal(getYmCallsByMethod('init').length, 1);
		assert.equal(getYmInitOptions().webvisor, false);
	});

	test('reject после accept сужает Metrika обратно до basic', async () => {
		initCookieConsent();
		await flushMetrikaInit(3000);

		clickDomElement('[data-cookie-consent-accept]');
		await flushMetrikaInit(0);

		clickDomElement('[data-cookie-consent-reject]');
		await flushMetrikaInit(0);

		assert.equal(getYmCallsByMethod('destruct').length, 0);
		assert.equal(getYmCallsByMethod('init').length, 1);
		assert.equal(getYmLastCallValue('clickmap'), false);
		assert.equal(getYmLastCallValue('webvisor'), false);
		assert.equal(window.__metrikaMode, 'basic');
	});

	test('reopen настроек не меняет Metrika до клика accept/reject', async () => {
		initCookieConsent();
		await flushMetrikaInit(3000);

		clickDomElement('[data-cookie-consent-accept]');
		await flushMetrikaInit(0);

		const clickmapCountBeforeReopen = getYmCallsByMethod('clickmap').length;
		const webvisorCountBeforeReopen = getYmCallsByMethod('webvisor').length;

		clickDomElement('[data-cookie-consent-settings]');

		assert.equal(getYmCallsByMethod('clickmap').length, clickmapCountBeforeReopen);
		assert.equal(getYmCallsByMethod('webvisor').length, webvisorCountBeforeReopen);
	});

	test('повторный визит с accepted не показывает баннер и открывает настройки', async () => {
		// biome-ignore lint/suspicious/noDocumentCookie: cookie mock in test
		document.cookie = `${COOKIE_CONSENT_COOKIE_NAME}=${COOKIE_CONSENT_VALUE_ACCEPTED}`;

		assert.equal(readConsent(), COOKIE_CONSENT_VALUE_ACCEPTED);

		initCookieConsent();
		await flushMetrikaInit(10);

		assert.ok(document.querySelector('.cookie-consent')?.hasAttribute('hidden'));
		assert.equal(document.querySelector('[data-cookie-consent-settings]')?.hasAttribute('hidden'), false);
	});

	test('повторный визит с accepted читает cookie без пробела после точки с запятой', async () => {
		Object.defineProperty(document, 'cookie', {
			configurable: true,
			value: `other=1;${COOKIE_CONSENT_COOKIE_NAME}=${COOKIE_CONSENT_VALUE_ACCEPTED}`,
			writable: true,
		});

		assert.equal(readConsent(), COOKIE_CONSENT_VALUE_ACCEPTED);

		initCookieConsent();
		await flushMetrikaInit(0);

		assert.ok(document.querySelector('.cookie-consent')?.hasAttribute('hidden'));
	});

	test('повторный визит с accepted инициализирует full Metrika', async () => {
		// biome-ignore lint/suspicious/noDocumentCookie: cookie mock in test
		document.cookie = `${COOKIE_CONSENT_COOKIE_NAME}=${COOKIE_CONSENT_VALUE_ACCEPTED}`;

		initCookieConsent();
		await flushMetrikaInit(3000);

		assert.equal(getYmCallsByMethod('init').length, 1);
		assert.equal(getYmInitOptions().webvisor, true);
	});

	test('excludePathnamePrefixes скрывает UI, но загружает Metrika при accepted', async () => {
		setSiteConfig({
			cookieConsent: { excludePathnamePrefixes: ['/manuscript'] },
			yandexMetrikaId: 99938263,
		});
		// biome-ignore lint/suspicious/noDocumentCookie: cookie mock in test
		document.cookie = `${COOKIE_CONSENT_COOKIE_NAME}=${COOKIE_CONSENT_VALUE_ACCEPTED}`;
		Object.defineProperty(window.location, 'pathname', {
			configurable: true,
			value: '/manuscript/poem/1',
		});

		initCookieConsent();
		await flushMetrikaInit(0);

		assert.ok(document.querySelector('.cookie-consent')?.hasAttribute('hidden'));
		assert.equal(typeof window.ym, 'function');
	});

	test('excludePathnamePrefixes без consent загружает basic Metrika', async () => {
		setSiteConfig({
			cookieConsent: { excludePathnamePrefixes: ['/manuscript'] },
			yandexMetrikaId: 99938263,
		});
		Object.defineProperty(window.location, 'pathname', {
			configurable: true,
			value: '/manuscript/poem/1',
		});

		initCookieConsent();
		await flushMetrikaInit(3000);

		assert.ok(document.querySelector('.cookie-consent')?.hasAttribute('hidden'));
		assert.equal(getYmCallsByMethod('init').length, 1);
		assert.equal(getYmInitOptions().webvisor, false);
	});

	test('hide баннера восстанавливает scroll у data-layout у дна страницы', async () => {
		document.body.innerHTML = /* html */ `
			<div data-layout style="height: 100px; overflow: auto">
				<div style="height: 300px">Content</div>
			</div>
			<div class="cookie-consent" style="height: 40px">
				<button type="button" data-cookie-consent-accept>Принять</button>
				<button type="button" data-cookie-consent-reject>Отклонить</button>
			</div>
			<button type="button" data-cookie-consent-settings hidden>Настройки cookie</button>
		`;

		const layout = document.querySelector('[data-layout]');
		assert.ok(layout instanceof HTMLElement);
		layout.scrollTop = layout.scrollHeight - layout.clientHeight;

		initCookieConsent();
		await flushMetrikaInit(0);

		clickDomElement('[data-cookie-consent-reject]');
		await flushMetrikaInit(0);

		assert.equal(layout.scrollTop, layout.scrollHeight - layout.clientHeight);
	});
});
