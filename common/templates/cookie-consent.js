import { COOKIE_CONSENT_BANNER_CLASS, COOKIE_CONSENT_COOKIE_NAME } from '#core/common/lib/cookie-consent-constants.js';
import { renderHasConsentCookieInlineHelper } from '#core/common/lib/cookie-consent-parse.js';
import { renderCookieConsentReserveInlineHelper } from '#core/common/lib/cookie-consent-reserve-inline.js';
import { resolveCookieConsentShowDelay } from '#core/common/lib/cookie-consent-show-delay.js';
import { getCookieConsentTexts } from '#core/common/lib/cookie-consent-texts.js';
import { getSiteConfig } from '#core/common/lib/site-config.js';
import { shouldIncludeYandexMetrika } from '#core/common/lib/yandex-metrika-guard.js';

/** @type {(options?: Pick<YandexMetrikaOptions, 'pathname' | 'requestPathname'>) => string} */
function renderCookieConsent({ pathname = '', requestPathname = '' } = {}) {
	if (!shouldIncludeYandexMetrika({ pathname, requestPathname })) {
		return '';
	}

	const { cookieConsent = {} } = getSiteConfig();
	const cookieName = cookieConsent.cookieName ?? COOKIE_CONSENT_COOKIE_NAME;
	const privacyHref = cookieConsent.privacyHref ?? '/privacy';
	const { accept, banner, privacyLink, reject } = getCookieConsentTexts();
	const bannerAttributes = renderCookieConsentBannerAttributes(pathname);

	return /* html */ `
		<div class="${COOKIE_CONSENT_BANNER_CLASS}" role="dialog" aria-live="polite" aria-label="Согласие на использование cookies"${bannerAttributes ? ` ${bannerAttributes}` : ''} hidden>
			<p class="cookie-consent__text">
				${banner}
				<a class="cookie-consent__link" href="${privacyHref}">${privacyLink}</a>.
			</p>
			<div class="cookie-consent__actions">
				<button class="cookie-consent__button" type="button" data-cookie-consent-accept>${accept}</button>
				<button
					class="cookie-consent__button cookie-consent__button--reject"
					type="button"
					data-cookie-consent-reject
				>${reject}</button>
			</div>
		</div>
		${renderCookieConsentRevealScript(cookieName)}
	`;
}

/** @type {(pathname?: string) => string} */
function renderCookieConsentBannerAttributes(pathname = '') {
	const { showDelayMs, showDelayMsReducedMotion } = resolveCookieConsentShowDelay(pathname);

	if (showDelayMs <= 0) {
		return '';
	}

	const attributes = [`data-cookie-consent-show-delay="${showDelayMs}"`];

	if (showDelayMsReducedMotion > 0) {
		attributes.push(`data-cookie-consent-show-delay-reduced="${showDelayMsReducedMotion}"`);
	}

	return attributes.join(' ');
}

/** @type {(cookieName?: string) => string} */
function renderCookieConsentRevealScript(cookieName = COOKIE_CONSENT_COOKIE_NAME) {
	return /* html */ `
		<script>
			${renderHasConsentCookieInlineHelper()}
			${renderCookieConsentReserveInlineHelper()}
			try {
				const banner = document.querySelector('.${COOKIE_CONSENT_BANNER_CLASS}');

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

				if (hasSiteCoreConsentCookie(document.cookie, '${cookieName}')) {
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
		</script>`;
}

export { renderCookieConsent };
