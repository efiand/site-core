import {
	COOKIE_CONSENT_VALUE_ACCEPTED,
	COOKIE_CONSENT_VALUE_REJECTED,
} from '#core/common/lib/cookie-consent-constants.js';

/** @type {(cookieHeader: string, cookieName: string) => boolean} */
function hasConsentCookie(cookieHeader, cookieName) {
	return parseConsentCookie(cookieHeader, cookieName) !== undefined;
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

		const value = valueParts.join('=').trim();
		if (value === COOKIE_CONSENT_VALUE_ACCEPTED || value === COOKIE_CONSENT_VALUE_REJECTED) {
			return value;
		}
	}

	return undefined;
}

/** @type {() => string} */
function renderHasConsentCookieInlineHelper() {
	return `function hasSiteCoreConsentCookie(h,n){for(const p of h.split(';')){const[name,...vp]=p.trim().split('=');if(name!==n)continue;const v=vp.join('=').trim();if(v==='${COOKIE_CONSENT_VALUE_ACCEPTED}'||v==='${COOKIE_CONSENT_VALUE_REJECTED}')return!0}return!1}`;
}

export { hasConsentCookie, parseConsentCookie, renderHasConsentCookieInlineHelper };
