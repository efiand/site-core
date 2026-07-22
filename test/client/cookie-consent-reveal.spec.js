// @ts-nocheck
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { Window } from 'happy-dom';
import {
	COOKIE_CONSENT_COOKIE_NAME,
	COOKIE_CONSENT_VALUE_ACCEPTED,
} from '#core/common/lib/cookie-consent-constants.js';
import { setSiteConfig } from '#core/common/lib/site-config.js';
import { renderCookieConsent } from '#core/common/templates/cookie-consent.js';

describe('Клиент/cookie-consent-reveal', () => {
	beforeEach(() => {
		const window = new Window({
			settings: {
				disableJavaScriptFileLoading: true,
				handleDisabledFileLoadingAsSuccess: true,
			},
		});
		globalThis.window = window;
		globalThis.document = window.document;
		setSiteConfig({ yandexMetrikaId: 99938263 });
	});

	afterEach(() => {
		delete globalThis.window;
		delete globalThis.document;
		setSiteConfig({ yandexMetrikaId: 0 });
	});

	test('reveal-скрипт не показывает баннер при сохранённом consent до initCookieConsent', () => {
		const markup = renderCookieConsent({ pathname: '/' });
		document.body.innerHTML = markup;

		Object.defineProperty(document, 'cookie', {
			configurable: true,
			value: `other=1;${COOKIE_CONSENT_COOKIE_NAME}=${COOKIE_CONSENT_VALUE_ACCEPTED}`,
			writable: true,
		});

		const scriptMatch = markup.match(/<script>([\s\S]*?)<\/script>/);
		assert.ok(scriptMatch, 'reveal script present');

		new Function(scriptMatch[1])();

		assert.ok(document.querySelector('.cookie-consent')?.hasAttribute('hidden'));
	});

	test('reveal-скрипт показывает баннер без consent до initCookieConsent', () => {
		const markup = renderCookieConsent({ pathname: '/' });
		document.body.innerHTML = markup;

		Object.defineProperty(document, 'cookie', {
			configurable: true,
			value: '',
			writable: true,
		});

		const banner = document.querySelector('.cookie-consent');
		Object.defineProperty(banner, 'offsetHeight', {
			configurable: true,
			value: 120,
		});

		const scriptMatch = markup.match(/<script>([\s\S]*?)<\/script>/);
		new Function(scriptMatch[1])();

		assert.equal(document.querySelector('.cookie-consent')?.hasAttribute('hidden'), false);
		assert.equal(document.documentElement.style.getPropertyValue('--cookie-consent-reserve-height'), '120px');
	});
});
