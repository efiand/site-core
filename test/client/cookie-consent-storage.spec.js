// @ts-nocheck
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { Window } from 'happy-dom';
import {
	clearConsent,
	parseConsentCookie,
	readConsent,
	writeConsent,
} from '#core/client/lib/cookie-consent-storage.js';
import {
	COOKIE_CONSENT_COOKIE_NAME,
	COOKIE_CONSENT_VALUE_ACCEPTED,
} from '#core/common/lib/cookie-consent-constants.js';

/** @type {Map<string, string>} */
let cookies = new Map();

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

describe('Клиент/cookie-consent-storage', () => {
	beforeEach(() => {
		cookies = new Map();
		const window = new Window();
		globalThis.window = window;
		globalThis.document = window.document;
		installCookieMock();
	});

	afterEach(() => {
		delete globalThis.window;
		delete globalThis.document;
	});

	test('parseConsentCookie читает accepted и rejected', () => {
		const cookieHeader = `${COOKIE_CONSENT_COOKIE_NAME}=${COOKIE_CONSENT_VALUE_ACCEPTED}; other=1`;

		assert.equal(parseConsentCookie(cookieHeader, COOKIE_CONSENT_COOKIE_NAME), COOKIE_CONSENT_VALUE_ACCEPTED);
		assert.equal(parseConsentCookie('site-core-cookie-consent=rejected', COOKIE_CONSENT_COOKIE_NAME), 'rejected');
		assert.equal(parseConsentCookie('other=1', COOKIE_CONSENT_COOKIE_NAME), undefined);
		assert.equal(parseConsentCookie('site-core-cookie-consent=unknown', COOKIE_CONSENT_COOKIE_NAME), undefined);
	});

	test('writeConsent и readConsent синхронизируют cookie', () => {
		writeConsent(COOKIE_CONSENT_VALUE_ACCEPTED);

		assert.equal(readConsent(), COOKIE_CONSENT_VALUE_ACCEPTED);

		clearConsent();

		assert.equal(readConsent(), undefined);
	});
});
