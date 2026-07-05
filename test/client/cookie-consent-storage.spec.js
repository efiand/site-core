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

describe('Клиент/cookie-consent-storage', () => {
	beforeEach(() => {
		const window = new Window();
		globalThis.window = window;
		globalThis.document = window.document;
	});

	afterEach(() => {
		delete globalThis.window;
		delete globalThis.document;
		delete globalThis.localStorage;
	});

	test('parseConsentCookie читает accepted и rejected', () => {
		const cookieHeader = `${COOKIE_CONSENT_COOKIE_NAME}=${COOKIE_CONSENT_VALUE_ACCEPTED}; other=1`;

		assert.equal(parseConsentCookie(cookieHeader, COOKIE_CONSENT_COOKIE_NAME), COOKIE_CONSENT_VALUE_ACCEPTED);
		assert.equal(parseConsentCookie('site-core-cookie-consent=rejected', COOKIE_CONSENT_COOKIE_NAME), 'rejected');
		assert.equal(parseConsentCookie('other=1', COOKIE_CONSENT_COOKIE_NAME), undefined);
		assert.equal(parseConsentCookie('site-core-cookie-consent=unknown', COOKIE_CONSENT_COOKIE_NAME), undefined);
	});

	test('writeConsent и readConsent синхронизируют localStorage', () => {
		const storage = new Map();

		Object.defineProperty(globalThis, 'localStorage', {
			configurable: true,
			value: {
				getItem: (key) => storage.get(key) ?? null,
				removeItem: (key) => {
					storage.delete(key);
				},
				setItem: (key, value) => {
					storage.set(key, value);
				},
			},
		});

		Object.defineProperty(document, 'cookie', {
			configurable: true,
			get: () => '',
			set: () => {},
		});

		writeConsent(COOKIE_CONSENT_VALUE_ACCEPTED);

		assert.equal(storage.get(COOKIE_CONSENT_COOKIE_NAME), COOKIE_CONSENT_VALUE_ACCEPTED);
		assert.equal(readConsent(), COOKIE_CONSENT_VALUE_ACCEPTED);

		clearConsent();

		assert.equal(storage.has(COOKIE_CONSENT_COOKIE_NAME), false);
	});
});
