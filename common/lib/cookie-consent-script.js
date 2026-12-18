import { COOKIE_CONSENT_BANNER_CLASS, COOKIE_CONSENT_COOKIE_NAME } from '#core/common/lib/cookie-consent-constants.js';
import { renderHasConsentCookieInlineHelper } from '#core/common/lib/cookie-consent-parse.js';
import { renderCookieConsentReserveInlineHelper } from '#core/common/lib/cookie-consent-reserve-inline.js';

/**
 * Источник reveal-скрипта cookie-consent — внешний `/cookie-consent.js` на сборке хоста,
 * чтобы `script-src 'self'` работал без `'unsafe-inline'`. Имя cookie берётся из
 * data-атрибута баннера — скрипт общий для всех хостов.
 *
 * @type {() => string}
 */
function renderCookieConsentScriptSource() {
	return /* js */ `(() => {
		${renderHasConsentCookieInlineHelper()}
		${renderCookieConsentReserveInlineHelper()}
		try {
			const banner = document.querySelector('.${COOKIE_CONSENT_BANNER_CLASS}');
			const cookieName = banner?.dataset.cookieConsentName || '${COOKIE_CONSENT_COOKIE_NAME}';

			const cancelReveal = () => {
				if (globalThis.__siteCoreCookieConsentRevealTimeout) {
					globalThis.clearTimeout(globalThis.__siteCoreCookieConsentRevealTimeout);
					globalThis.__siteCoreCookieConsentRevealTimeout = 0;
				}
			};

			const hideBanner = () => {
				cancelReveal();
				unbindCookieConsentReserve();
				banner?.setAttribute('hidden', '');
				delete banner?.dataset.cookieConsentRevealScheduled;
			};

			if (hasSiteCoreConsentCookie(document.cookie, cookieName)) {
				hideBanner();
			} else if (banner) {
				let delayMs = Number(banner.dataset.cookieConsentShowDelay) || 0;
				const delayReducedMs = Number(banner.dataset.cookieConsentShowDelayReduced);

				try {
					if (window.matchMedia('(prefers-reduced-motion: reduce)').matches && delayReducedMs > 0) {
						delayMs = delayReducedMs;
					}
				} catch {}

				function showBanner() {
					banner.removeAttribute('hidden');
					delete banner.dataset.cookieConsentRevealScheduled;
					bindCookieConsentReserve(banner);
				}

				if (delayMs > 0) {
					banner.dataset.cookieConsentRevealScheduled = '1';
					globalThis.__siteCoreCookieConsentRevealTimeout = globalThis.setTimeout(showBanner, delayMs);
				} else {
					showBanner();
				}
			}
		} catch {}
	})();`;
}

export { renderCookieConsentScriptSource };
