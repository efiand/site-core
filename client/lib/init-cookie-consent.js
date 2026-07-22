/// <reference path="../../types/index.d.ts" />

import {
	bindCookieConsentReserve,
	getLayoutScrollElement,
	restoreLayoutScrollToBottom,
	scheduleLayoutFrame,
	unbindCookieConsentReserveObserver,
	wasLayoutScrolledToBottom,
} from '#core/client/lib/cookie-consent-reserve.js';
import { clearConsent, readConsent, writeConsent } from '#core/client/lib/cookie-consent-storage.js';
import {
	YANDEX_METRIKA_MODE_BASIC,
	YANDEX_METRIKA_MODE_FULL,
	downgradeMetrikaToBasic,
	initYandexMetrika,
	upgradeMetrikaToFull,
} from '#core/client/lib/init-yandex-metrika.js';
import {
	COOKIE_CONSENT_BANNER_CLASS,
	COOKIE_CONSENT_SETTINGS_SELECTOR,
	COOKIE_CONSENT_VALUE_ACCEPTED,
	COOKIE_CONSENT_VALUE_REJECTED,
} from '#core/common/lib/cookie-consent-constants.js';
import { isExcludedCookieConsentPath } from '#core/common/lib/cookie-consent-excluded-path.js';
import { getSiteConfig } from '#core/common/lib/site-config.js';

/** @type {(banner: ParentNode) => void} */
function bindCookieConsentBanner(banner) {
	const acceptButton = banner.querySelector('[data-cookie-consent-accept]');
	const rejectButton = banner.querySelector('[data-cookie-consent-reject]');

	if (!acceptButton || !rejectButton) {
		return;
	}

	acceptButton.addEventListener('click', () => {
		writeConsent(COOKIE_CONSENT_VALUE_ACCEPTED);
		hideCookieConsentBanner();
		setCookieConsentSettingsVisible(true);
		upgradeMetrikaToFull();
	});

	rejectButton.addEventListener('click', () => {
		writeConsent(COOKIE_CONSENT_VALUE_REJECTED);
		hideCookieConsentBanner();
		setCookieConsentSettingsVisible(true);
		downgradeMetrikaToBasic();
	});
}

/** @type {() => void} */
function bindCookieConsentPageshow() {
	if (window.__siteCoreCookieConsentPageshowBound) {
		return;
	}

	window.__siteCoreCookieConsentPageshowBound = true;
	window.addEventListener('pageshow', (event) => {
		if (!event.persisted) {
			return;
		}

		const consent = readConsent();

		if (consent === COOKIE_CONSENT_VALUE_ACCEPTED || consent === COOKIE_CONSENT_VALUE_REJECTED) {
			hideCookieConsentBanner();
			setCookieConsentSettingsVisible(true);
		}

		scheduleMetrikaFromConsent({ immediate: true });
	});
}

/** @type {() => void} */
function bindCookieConsentSettings() {
	for (const control of getCookieConsentSettingsControls()) {
		if (control.dataset.cookieConsentBound) {
			continue;
		}

		control.dataset.cookieConsentBound = '1';
		control.addEventListener('click', reopenCookieConsent);
	}
}

/** @type {() => void} */
function cancelCookieConsentBannerReveal() {
	const timeoutId = window.__siteCoreCookieConsentRevealTimeout;

	if (timeoutId) {
		window.clearTimeout(timeoutId);
		window.__siteCoreCookieConsentRevealTimeout = 0;
	}
}

/** @type {() => HTMLElement | null} */
function getCookieConsentBanner() {
	return document.querySelector(`.${COOKIE_CONSENT_BANNER_CLASS}`);
}

/** @type {() => HTMLElement[]} */
function getCookieConsentSettingsControls() {
	return /** @type {HTMLElement[]} */ ([...document.querySelectorAll(COOKIE_CONSENT_SETTINGS_SELECTOR)]);
}

/** @type {() => void} */
function hideCookieConsentBanner() {
	cancelCookieConsentBannerReveal();
	const layoutElement = getLayoutScrollElement();
	const wasAtBottom = layoutElement ? wasLayoutScrolledToBottom(layoutElement) : false;

	unbindCookieConsentReserveObserver();
	getCookieConsentBanner()?.setAttribute('hidden', '');

	if (layoutElement && wasAtBottom) {
		scheduleLayoutFrame(() => {
			restoreLayoutScrollToBottom(layoutElement);
		});
	}
}

/** @type {() => void} */
function initCookieConsent() {
	if (!getSiteConfig().yandexMetrikaId) {
		hideCookieConsentBanner();
		return;
	}

	const consent = readConsent();

	if (isExcludedCookieConsentPath(window.location.pathname)) {
		hideCookieConsentBanner();
	} else {
		bindCookieConsentSettings();

		if (consent === COOKIE_CONSENT_VALUE_ACCEPTED || consent === COOKIE_CONSENT_VALUE_REJECTED) {
			hideCookieConsentBanner();
			setCookieConsentSettingsVisible(true);
		} else {
			const banner = getCookieConsentBanner();
			if (banner?.hasAttribute('hidden') && !banner.dataset.cookieConsentRevealScheduled) {
				showCookieConsentBanner();
			}

			if (banner) {
				bindCookieConsentBanner(banner);

				if (!banner.hasAttribute('hidden')) {
					bindCookieConsentReserve(banner);
				}
			}

			setCookieConsentSettingsVisible(false);
		}
	}

	scheduleMetrikaFromConsent();
	bindCookieConsentPageshow();
}

/** @type {() => void} */
function reopenCookieConsent() {
	clearConsent();
	showCookieConsentBanner({ immediate: true });
	setCookieConsentSettingsVisible(false);

	const banner = getCookieConsentBanner();
	if (banner) {
		bindCookieConsentBanner(banner);
	}
}

/** @type {(banner: HTMLElement) => number} */
function resolveBannerShowDelayMs(banner) {
	const showDelayMs = Number(banner.dataset.cookieConsentShowDelay) || 0;

	if (showDelayMs <= 0) {
		return 0;
	}

	const reducedDelayMs = Number(banner.dataset.cookieConsentShowDelayReduced);

	try {
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches && reducedDelayMs > 0) {
			return reducedDelayMs;
		}
	} catch {}

	return showDelayMs;
}

/** @type {(options?: { immediate?: boolean }) => void} */
function scheduleMetrikaFromConsent({ immediate = false } = {}) {
	const consent = readConsent();
	const mode = consent === COOKIE_CONSENT_VALUE_ACCEPTED ? YANDEX_METRIKA_MODE_FULL : YANDEX_METRIKA_MODE_BASIC;

	initYandexMetrika({
		delayMs: immediate ? 0 : undefined,
		mode,
	});
}

/** @type {(visible: boolean) => void} */
function setCookieConsentSettingsVisible(visible) {
	for (const control of getCookieConsentSettingsControls()) {
		if (visible) {
			control.removeAttribute('hidden');
			continue;
		}

		control.setAttribute('hidden', '');
	}
}

/** @type {(options?: { immediate?: boolean }) => void} */
function showCookieConsentBanner({ immediate = false } = {}) {
	const banner = getCookieConsentBanner();
	if (!banner) {
		return;
	}

	cancelCookieConsentBannerReveal();
	delete banner.dataset.cookieConsentRevealScheduled;

	if (immediate) {
		banner.removeAttribute('hidden');
		bindCookieConsentReserve(banner);
		return;
	}

	const delayMs = resolveBannerShowDelayMs(banner);

	if (delayMs <= 0) {
		banner.removeAttribute('hidden');
		bindCookieConsentReserve(banner);
		return;
	}

	banner.dataset.cookieConsentRevealScheduled = '1';
	window.__siteCoreCookieConsentRevealTimeout = window.setTimeout(() => {
		window.__siteCoreCookieConsentRevealTimeout = 0;
		delete banner.dataset.cookieConsentRevealScheduled;
		banner.removeAttribute('hidden');
		bindCookieConsentReserve(banner);
	}, delayMs);
}

export { initCookieConsent };
