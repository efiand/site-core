// @ts-nocheck
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { Window } from 'happy-dom';
import {
	COOKIE_CONSENT_RESERVE_HEIGHT_VAR,
	syncCookieConsentReserveHeight,
	unbindCookieConsentReserveObserver,
} from '#core/client/lib/cookie-consent-reserve.js';

describe('Клиент/cookie-consent-reserve', () => {
	beforeEach(() => {
		const window = new Window();
		globalThis.window = window;
		globalThis.document = window.document;
	});

	afterEach(() => {
		unbindCookieConsentReserveObserver();
		delete globalThis.window;
		delete globalThis.document;
	});

	test('syncCookieConsentReserveHeight выставляет высоту баннера', () => {
		document.body.innerHTML = /* html */ `
			<div data-layout></div>
			<div class="cookie-consent">Banner</div>
		`;

		const banner = document.querySelector('.cookie-consent');
		Object.defineProperty(banner, 'offsetHeight', {
			configurable: true,
			value: 120,
		});

		syncCookieConsentReserveHeight(banner);

		assert.equal(document.documentElement.style.getPropertyValue(COOKIE_CONSENT_RESERVE_HEIGHT_VAR), '120px');
	});

	test('syncCookieConsentReserveHeight с hidden снимает CSS var', () => {
		document.body.innerHTML = /* html */ `<div class="cookie-consent" hidden>Banner</div>`;

		syncCookieConsentReserveHeight(document.querySelector('.cookie-consent'));

		assert.equal(document.documentElement.style.getPropertyValue(COOKIE_CONSENT_RESERVE_HEIGHT_VAR), '');
	});

	test('unbindCookieConsentReserveObserver снимает CSS var', () => {
		document.documentElement.style.setProperty(COOKIE_CONSENT_RESERVE_HEIGHT_VAR, '120px');

		unbindCookieConsentReserveObserver();

		assert.equal(document.documentElement.style.getPropertyValue(COOKIE_CONSENT_RESERVE_HEIGHT_VAR), '');
	});
});
