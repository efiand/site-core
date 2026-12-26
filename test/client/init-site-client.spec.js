import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { initSiteClient } from '#core/client/lib/init-site-client.js';
import {
	COOKIE_CONSENT_COOKIE_NAME,
	COOKIE_CONSENT_VALUE_ACCEPTED,
} from '#core/common/lib/cookie-consent-constants.js';
import { setSiteConfig } from '#core/common/lib/site-config.js';
import { setupDomFixture, teardownDomFixture } from '#core/test-helpers/dom-fixture.js';

describe('Клиент/init-site-client', () => {
	afterEach(() => {
		teardownDomFixture();
		setSiteConfig({ yandexMetrikaId: 0 });
	});

	test('initSiteClient без window — no-op', () => {
		/** @type {Partial<typeof globalThis>} */
		const scope = globalThis;

		// Глобаль в Node нет по умолчанию, но тесты-соседи могли его оставить.
		delete scope.window;

		assert.doesNotThrow(() => {
			initSiteClient();
		});
	});

	test('initSiteClient откладывает initCookieConsent до DOMContentLoaded без баннера в DOM', async () => {
		const window = setupDomFixture({
			settings: {
				disableJavaScriptFileLoading: true,
				handleDisabledFileLoadingAsSuccess: true,
			},
		});
		setSiteConfig({ yandexMetrikaId: 99938263 });

		Object.defineProperty(document, 'readyState', {
			configurable: true,
			value: 'loading',
		});

		initSiteClient();

		assert.equal(document.querySelector('.cookie-consent'), null);

		document.body.innerHTML = /* html */ `
			<div class="cookie-consent" hidden>
				<button type="button" data-cookie-consent-accept>Принять</button>
				<button type="button" data-cookie-consent-reject>Отклонить</button>
			</div>
		`;

		Object.defineProperty(document, 'cookie', {
			configurable: true,
			value: `${COOKIE_CONSENT_COOKIE_NAME}=${COOKIE_CONSENT_VALUE_ACCEPTED}`,
			writable: true,
		});

		document.dispatchEvent(new window.Event('DOMContentLoaded'));
		await new Promise((resolve) => setTimeout(resolve, 0));

		assert.ok(document.querySelector('.cookie-consent')?.hasAttribute('hidden'));
	});
});
