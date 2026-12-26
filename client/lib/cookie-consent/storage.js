/// <reference path="../../../types/index.d.ts" />

import { parseConsentCookie } from '#core/common/lib/cookie-consent/parse.js';
import { getCookieConsentStorageConfig } from '#core/common/lib/cookie-consent/storage-config.js';

/** @type {() => void} */
function clearConsent() {
	const { cookieName, domain } = getCookieConsentStorageConfig();
	const domainPart = domain ? `; domain=${domain}` : '';

	// biome-ignore lint/suspicious/noDocumentCookie: first-party consent cookie
	document.cookie = `${cookieName}=; path=/; max-age=0; SameSite=Lax${domainPart}`;
}

/** @type {() => CookieConsentValue | undefined} */
function readConsent() {
	if (typeof document === 'undefined') {
		return undefined;
	}

	const { cookieName } = getCookieConsentStorageConfig();

	return parseConsentCookie(document.cookie, cookieName);
}

/** @type {(value: CookieConsentValue) => void} */
function writeConsent(value) {
	const { cookieName, domain, maxAgeSeconds } = getCookieConsentStorageConfig();
	const domainPart = domain ? `; domain=${domain}` : '';

	// biome-ignore lint/suspicious/noDocumentCookie: first-party consent cookie
	document.cookie = `${cookieName}=${value}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax${domainPart}`;
}

export { clearConsent, parseConsentCookie, readConsent, writeConsent };
