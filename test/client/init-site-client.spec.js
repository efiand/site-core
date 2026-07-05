// @ts-nocheck
import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { Window } from 'happy-dom';
import { initSiteClient } from '#core/client/lib/init-site-client.js';
import {
	COOKIE_CONSENT_COOKIE_NAME,
	COOKIE_CONSENT_VALUE_ACCEPTED,
} from '#core/common/lib/cookie-consent-constants.js';
import { setSiteConfig } from '#core/common/lib/site-config.js';

describe('Клиент/init-site-client', () => {
	afterEach(() => {
		delete globalThis.window;
		delete globalThis.document;
		setSiteConfig({ yandexMetrikaId: 0 });
	});

	test('initSiteClient без window — no-op', () => {
		const previousWindow = globalThis.window;

		// @ts-expect-error тестовое окружение
		delete globalThis.window;

		assert.doesNotThrow(() => {
			initSiteClient();
		});

		globalThis.window = previousWindow;
	});

	test('initSiteClient откладывает initCookieConsent до DOMContentLoaded без баннера в DOM', async () => {
		const window = new Window({
			settings: {
				disableJavaScriptFileLoading: true,
				handleDisabledFileLoadingAsSuccess: true,
			},
		});
		globalThis.window = window;
		globalThis.document = window.document;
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
