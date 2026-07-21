// @ts-nocheck
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { Window } from 'happy-dom';
import { readConsent } from '#core/client/lib/cookie-consent-storage.js';
import { initCookieConsent } from '#core/client/lib/init-cookie-consent.js';
import {
	COOKIE_CONSENT_COOKIE_NAME,
	COOKIE_CONSENT_VALUE_ACCEPTED,
} from '#core/common/lib/cookie-consent-constants.js';
import { setSiteConfig } from '#core/common/lib/site-config.js';

/** @type {Map<string, string>} */
let cookies = new Map();

/** @type {unknown[][]} */
let ymCalls = [];

/** @type {(delayMs?: number) => Promise<void>} */
async function flushMetrikaInit(delayMs = 0) {
	await new Promise((resolve) => setTimeout(resolve, delayMs));
}

/** @type {(method: string) => unknown[][]} */
function getYmCallsByMethod(method) {
	return ymCalls.filter((args) => args[1] === method);
}

/** @type {() => void} */
function installCookieMock() {
	Object.defineProperty(globalThis.document, 'cookie', {
		configurable: true,
		get() {
			return [...cookies.entries()].map(([name, value]) => `${name}=${value}`).join('; ');
		},
		set(value) {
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
	/** @type {NonNullable<Window['ym']>} */
	const ymRecorder = function (...args) {
		ymCalls.push(args);
		const queue = ymRecorder.a || [];
		queue.push(args);
		ymRecorder.a = queue;
	};
	globalThis.window.ym = ymRecorder;
}

describe('Клиент/init-cookie-consent', () => {
	beforeEach(() => {
		cookies = new Map();
		const window = new Window({
			settings: {
				disableJavaScriptFileLoading: true,
				handleDisabledFileLoadingAsSuccess: true,
			},
		});
		globalThis.window = window;
		globalThis.document = window.document;
		installCookieMock();
		installYmRecorder();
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
		if (globalThis.window?.__metrikaInitTimeoutId) {
			globalThis.window.clearTimeout(globalThis.window.__metrikaInitTimeoutId);
		}

		delete process.env.DEV;
		delete globalThis.window;
		delete globalThis.document;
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

		await flushMetrikaInit(3001);

		assert.equal(globalThis.document.querySelectorAll('script[src*="mc.yandex.ru"]').length, 1);
		assert.equal(getYmCallsByMethod('init').length, 1);
		assert.equal(getYmCallsByMethod('init')[0][2].webvisor, false);
	});

	test('accept расширяет Metrika до full', async () => {
		initCookieConsent();
		await flushMetrikaInit(3001);

		globalThis.document.querySelector('[data-cookie-consent-accept]').click();
		await flushMetrikaInit(0);

		assert.equal(cookies.get(COOKIE_CONSENT_COOKIE_NAME), COOKIE_CONSENT_VALUE_ACCEPTED);
		assert.equal(document.querySelector('[data-cookie-consent-settings]')?.hidden, false);
		assert.equal(getYmCallsByMethod('destruct').length, 1);
		assert.equal(getYmCallsByMethod('init').at(-1)[2].webvisor, true);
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

		await new Promise((resolve) => setTimeout(resolve, 120));

		assert.equal(document.querySelector('.cookie-consent')?.hasAttribute('hidden'), false);
	});

	test('reject при basic Metrika остаётся в basic без destruct', async () => {
		initCookieConsent();
		await flushMetrikaInit(3001);

		globalThis.document.querySelector('[data-cookie-consent-reject]').click();
		await flushMetrikaInit(0);

		assert.equal(cookies.get(COOKIE_CONSENT_COOKIE_NAME), 'rejected');
		assert.equal(getYmCallsByMethod('destruct').length, 0);
		assert.equal(getYmCallsByMethod('init').length, 1);
		assert.equal(getYmCallsByMethod('init')[0][2].webvisor, false);
	});

	test('reject после accept сужает Metrika обратно до basic', async () => {
		initCookieConsent();
		await flushMetrikaInit(3001);

		globalThis.document.querySelector('[data-cookie-consent-accept]').click();
		await flushMetrikaInit(0);

		globalThis.document.querySelector('[data-cookie-consent-reject]').click();
		await flushMetrikaInit(0);

		assert.equal(getYmCallsByMethod('destruct').length, 2);
		assert.equal(getYmCallsByMethod('init').at(-1)[2].webvisor, false);
	});

	test('reopen настроек не меняет Metrika до клика accept/reject', async () => {
		initCookieConsent();
		await flushMetrikaInit(3001);

		globalThis.document.querySelector('[data-cookie-consent-accept]').click();
		await flushMetrikaInit(0);

		const initCountBeforeReopen = getYmCallsByMethod('init').length;
		const destructCountBeforeReopen = getYmCallsByMethod('destruct').length;

		document.querySelector('[data-cookie-consent-settings]').click();

		assert.equal(getYmCallsByMethod('init').length, initCountBeforeReopen);
		assert.equal(getYmCallsByMethod('destruct').length, destructCountBeforeReopen);
	});

	test('повторный визит с accepted не показывает баннер и открывает настройки', async () => {
		// biome-ignore lint/suspicious/noDocumentCookie: cookie mock in test
		document.cookie = `${COOKIE_CONSENT_COOKIE_NAME}=${COOKIE_CONSENT_VALUE_ACCEPTED}`;

		assert.equal(readConsent(), COOKIE_CONSENT_VALUE_ACCEPTED);

		initCookieConsent();
		await flushMetrikaInit(10);

		assert.ok(document.querySelector('.cookie-consent')?.hasAttribute('hidden'));
		assert.equal(document.querySelector('[data-cookie-consent-settings]')?.hidden, false);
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
		await flushMetrikaInit(3001);

		assert.equal(getYmCallsByMethod('init').length, 1);
		assert.equal(getYmCallsByMethod('init')[0][2].webvisor, true);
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
			value: '/manuscript/mad/1',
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
			value: '/manuscript/mad/1',
		});

		initCookieConsent();
		await flushMetrikaInit(3001);

		assert.ok(document.querySelector('.cookie-consent')?.hasAttribute('hidden'));
		assert.equal(getYmCallsByMethod('init').length, 1);
		assert.equal(getYmCallsByMethod('init')[0][2].webvisor, false);
	});
});
