/// <reference path="../../types/index.d.ts" />

import { initCookieConsent } from '#core/client/lib/cookie-consent/init.js';
import { COOKIE_CONSENT_BANNER_CLASS } from '#core/common/constants/cookie-consent.js';
import { log } from '#core/common/lib/log.js';

const BANNER_SELECTOR = `.${COOKIE_CONSENT_BANNER_CLASS}`;

/** @type {() => void} */
function initSiteClient() {
	if (typeof globalThis.window === 'undefined') {
		return;
	}

	registerServiceWorker();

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

/** @type {() => void} */
function registerServiceWorker() {
	if (!('serviceWorker' in navigator)) {
		return;
	}

	if (globalThis.window.location.protocol !== 'https:') {
		return;
	}

	navigator.serviceWorker.register('/sw.js').catch(reportServiceWorkerError);
}

/** @type {(error: unknown) => void} */
function reportServiceWorkerError(error) {
	log.warn('Service Worker не зарегистрирован.', error);
}

export { initSiteClient };
