import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
	COOKIE_CONSENT_COOKIE_NAME,
	COOKIE_CONSENT_VALUE_ACCEPTED,
} from '#core/common/lib/cookie-consent-constants.js';
import { hasConsentCookie, normalizeConsentValue, parseConsentCookie } from '#core/common/lib/cookie-consent-parse.js';

describe('Общее/cookie-consent-parse', () => {
	test('parseConsentCookie читает accepted и rejected', () => {
		const cookieHeader = `${COOKIE_CONSENT_COOKIE_NAME}=${COOKIE_CONSENT_VALUE_ACCEPTED}; other=1`;

		assert.equal(parseConsentCookie(cookieHeader, COOKIE_CONSENT_COOKIE_NAME), COOKIE_CONSENT_VALUE_ACCEPTED);
		assert.equal(parseConsentCookie('site-core-cookie-consent=rejected', COOKIE_CONSENT_COOKIE_NAME), 'rejected');
		assert.equal(parseConsentCookie('other=1', COOKIE_CONSENT_COOKIE_NAME), undefined);
		assert.equal(parseConsentCookie('site-core-cookie-consent=unknown', COOKIE_CONSENT_COOKIE_NAME), undefined);
	});

	test('parseConsentCookie читает cookie без пробела после точки с запятой', () => {
		const cookieHeader = `other=1;${COOKIE_CONSENT_COOKIE_NAME}=${COOKIE_CONSENT_VALUE_ACCEPTED}`;

		assert.equal(parseConsentCookie(cookieHeader, COOKIE_CONSENT_COOKIE_NAME), COOKIE_CONSENT_VALUE_ACCEPTED);
		assert.equal(hasConsentCookie(cookieHeader, COOKIE_CONSENT_COOKIE_NAME), true);
	});

	test('parseConsentCookie trim-ит пробелы и кавычки в value', () => {
		assert.equal(
			parseConsentCookie(`${COOKIE_CONSENT_COOKIE_NAME}=accepted `, COOKIE_CONSENT_COOKIE_NAME),
			COOKIE_CONSENT_VALUE_ACCEPTED,
		);
		assert.equal(
			parseConsentCookie(`${COOKIE_CONSENT_COOKIE_NAME}="accepted"`, COOKIE_CONSENT_COOKIE_NAME),
			COOKIE_CONSENT_VALUE_ACCEPTED,
		);
		assert.equal(normalizeConsentValue('"accepted"'), COOKIE_CONSENT_VALUE_ACCEPTED);
	});
});
