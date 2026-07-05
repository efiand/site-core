import {
	COOKIE_CONSENT_VALUE_ACCEPTED,
	COOKIE_CONSENT_VALUE_REJECTED,
} from '#core/common/lib/cookie-consent-constants.js';

/** @type {(cookieHeader: string, cookieName: string) => boolean} */
function hasConsentCookie(cookieHeader, cookieName) {
	return parseConsentCookie(cookieHeader, cookieName) !== undefined;
}

/** @type {(rawValue: string) => string} */
function normalizeConsentValue(rawValue) {
	const value = rawValue.trim();

	if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
		return value.slice(1, -1).trim();
	}

	return value;
}

/** @type {(cookieHeader: string, cookieName: string) => CookieConsentValue | undefined} */
function parseConsentCookie(cookieHeader, cookieName) {
	if (!cookieHeader) {
		return undefined;
	}

	for (const part of cookieHeader.split(';')) {
		const [name, ...valueParts] = part.trim().split('=');
		if (name !== cookieName) {
			continue;
		}

		const value = normalizeConsentValue(valueParts.join('='));
		if (value === COOKIE_CONSENT_VALUE_ACCEPTED || value === COOKIE_CONSENT_VALUE_REJECTED) {
			return value;
		}
	}

	return undefined;
}

/** @type {() => string} */
function renderHasConsentCookieInlineHelper() {
	return `function normalizeConsentValue(v){v=v.trim();if(v.startsWith('"')&&v.endsWith('"')||v.startsWith("'")&&v.endsWith("'"))return v.slice(1,-1).trim();return v}function hasSiteCoreConsentCookie(h,n){for(const p of h.split(';')){const[name,...vp]=p.trim().split('=');if(name!==n)continue;const v=normalizeConsentValue(vp.join('='));if(v==='${COOKIE_CONSENT_VALUE_ACCEPTED}'||v==='${COOKIE_CONSENT_VALUE_REJECTED}')return!0}try{const s=localStorage.getItem(n);if(s==='${COOKIE_CONSENT_VALUE_ACCEPTED}'||s==='${COOKIE_CONSENT_VALUE_REJECTED}')return!0}catch{}return!1}`;
}

export { hasConsentCookie, normalizeConsentValue, parseConsentCookie, renderHasConsentCookieInlineHelper };
