import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import {
	COOKIE_CONSENT_COOKIE_NAME,
	COOKIE_CONSENT_VALUE_ACCEPTED,
} from '#core/common/lib/cookie-consent-constants.js';
import { renderCookieConsentScriptSource } from '#core/common/lib/cookie-consent-script.js';
import { setSiteConfig } from '#core/common/lib/site-config.js';
import { renderCookieConsent } from '#core/common/templates/cookie-consent.js';
import { setupDomFixture, teardownDomFixture } from '#core/test-helpers/dom-fixture.js';

describe('Клиент/cookie-consent-reveal', () => {
	beforeEach(() => {
		setupDomFixture({
			settings: {
				disableJavaScriptFileLoading: true,
				handleDisabledFileLoadingAsSuccess: true,
			},
		});
		setSiteConfig({ yandexMetrikaId: 99938263 });
	});

	afterEach(() => {
		teardownDomFixture();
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

		new Function(renderCookieConsentScriptSource())();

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
		assert.ok(banner instanceof HTMLElement);
		Object.defineProperty(banner, 'offsetHeight', {
			configurable: true,
			value: 120,
		});

		new Function(renderCookieConsentScriptSource())();

		assert.equal(document.querySelector('.cookie-consent')?.hasAttribute('hidden'), false);
		assert.equal(document.documentElement.style.getPropertyValue('--cookie-consent-reserve-height'), '120px');
	});
});
