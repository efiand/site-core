import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import {
	COOKIE_CONSENT_RESERVE_HEIGHT_VAR,
	syncCookieConsentReserveHeight,
	unbindCookieConsentReserveObserver,
} from '#core/client/lib/cookie-consent/reserve.js';
import { setupDomFixture, teardownDomFixture } from '#core/test-helpers/dom-fixture.js';

describe('Клиент/cookie-consent/reserve', () => {
	beforeEach(() => {
		setupDomFixture();
	});

	afterEach(() => {
		unbindCookieConsentReserveObserver();
		teardownDomFixture();
	});

	test('syncCookieConsentReserveHeight выставляет высоту баннера', () => {
		document.body.innerHTML = /* html */ `
			<div data-layout></div>
			<div class="cookie-consent">Banner</div>
		`;

		const banner = document.querySelector('.cookie-consent');
		assert.ok(banner instanceof HTMLElement);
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
