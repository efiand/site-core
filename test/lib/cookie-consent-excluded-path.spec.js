import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import {
	getCookieConsentPathCandidates,
	isExcludedCookieConsentPath,
} from '#core/common/lib/cookie-consent-excluded-path.js';
import { setSiteConfig } from '#core/common/lib/site-config.js';

describe('Общее/Cookie-consent-excluded-path', () => {
	afterEach(() => {
		setSiteConfig({ cookieConsent: {} });
	});

	test('getCookieConsentPathCandidates объединяет pathname и requestPathname', () => {
		assert.deepEqual(getCookieConsentPathCandidates('/mad/1', '/manuscript/mad/1'), ['/manuscript/mad/1', '/mad/1']);
	});

	test('isExcludedCookieConsentPath true для служебных маршрутов', () => {
		assert.equal(isExcludedCookieConsentPath('/__/404'), true);
	});

	test('isExcludedCookieConsentPath false без excludePathnamePrefixes', () => {
		assert.equal(isExcludedCookieConsentPath('/'), false);
	});

	test('isExcludedCookieConsentPath учитывает excludePathnamePrefixes', () => {
		setSiteConfig({ cookieConsent: { excludePathnamePrefixes: ['/manuscript'] } });

		assert.equal(isExcludedCookieConsentPath('/mad/1', '/manuscript/mad/1'), true);
		assert.equal(isExcludedCookieConsentPath('/mad/1', '/mad/1'), false);
		assert.equal(isExcludedCookieConsentPath('/manuscript/mad/1'), true);
	});
});
