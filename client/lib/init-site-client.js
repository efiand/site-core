/// <reference path="../../types/index.d.ts" />

import { initCookieConsent } from '#core/client/lib/init-cookie-consent.js';
import { COOKIE_CONSENT_BANNER_CLASS } from '#core/common/lib/cookie-consent-constants.js';

const BANNER_SELECTOR = `.${COOKIE_CONSENT_BANNER_CLASS}`;

/** @type {() => void} */
function initSiteClient() {
	if (typeof globalThis.window === 'undefined') {
		return;
	}

	if (document.querySelector(BANNER_SELECTOR)) {
		initCookieConsent();
		return;
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', initCookieConsent, { once: true });
		return;
	}

	initCookieConsent();
}

export { initSiteClient };
