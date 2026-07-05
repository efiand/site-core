/// <reference path="../../types/index.d.ts" />

import {
	COOKIE_CONSENT_VALUE_ACCEPTED,
	COOKIE_CONSENT_VALUE_REJECTED,
} from '#core/common/lib/cookie-consent-constants.js';
import { parseConsentCookie } from '#core/common/lib/cookie-consent-parse.js';
import { getCookieConsentStorageConfig } from '#core/common/lib/cookie-consent-storage-config.js';

/** @type {() => void} */
function clearConsent() {
	const { cookieName, domain } = getCookieConsentStorageConfig();
	const domainPart = domain ? `; domain=${domain}` : '';

	// biome-ignore lint/suspicious/noDocumentCookie: first-party consent cookie
	document.cookie = `${cookieName}=; path=/; max-age=0; SameSite=Lax${domainPart}`;

	try {
		localStorage.removeItem(cookieName);
	} catch {}
}

/** @type {() => CookieConsentValue | undefined} */
function readConsent() {
	if (typeof document === 'undefined') {
		return undefined;
	}

	const { cookieName } = getCookieConsentStorageConfig();
	const fromCookie = parseConsentCookie(document.cookie, cookieName);

	if (fromCookie) {
		return fromCookie;
	}

	return readConsentFromStorage(cookieName);
}

/** @type {(cookieName: string) => CookieConsentValue | undefined} */
function readConsentFromStorage(cookieName) {
	try {
		const value = localStorage.getItem(cookieName);
		if (value === COOKIE_CONSENT_VALUE_ACCEPTED || value === COOKIE_CONSENT_VALUE_REJECTED) {
			return value;
		}
	} catch {}

	return undefined;
}

/** @type {(value: CookieConsentValue) => void} */
function writeConsent(value) {
	const { cookieName, domain, maxAgeSeconds } = getCookieConsentStorageConfig();
	const domainPart = domain ? `; domain=${domain}` : '';

	// biome-ignore lint/suspicious/noDocumentCookie: first-party consent cookie
	document.cookie = `${cookieName}=${value}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax${domainPart}`;

	try {
		localStorage.setItem(cookieName, value);
	} catch {}
}

export { clearConsent, parseConsentCookie, readConsent, writeConsent };
