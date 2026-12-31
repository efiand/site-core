/// <reference path="../../types/index.d.ts" />

import { COOKIE_CONSENT_BANNER_CLASS, COOKIE_CONSENT_COOKIE_NAME } from '#core/common/constants/cookie-consent.js';
import { buildAssetQuery } from '#core/common/lib/asset-version.js';
import { resolveCookieConsentShowDelay } from '#core/common/lib/cookie-consent/show-delay.js';
import { getCookieConsentTexts } from '#core/common/lib/cookie-consent/texts.js';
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
	const bannerAttributesTemplate = renderCookieConsentBannerAttributes(pathname);

	return /* html */ `
		<div class="${COOKIE_CONSENT_BANNER_CLASS}" role="dialog" aria-live="polite" aria-label="Согласие на использование cookies" data-cookie-consent-name="${cookieName}"${bannerAttributesTemplate ? ` ${bannerAttributesTemplate}` : ''} hidden>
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
		${renderCookieConsentRevealScript()}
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

/** @type {() => string} */
function renderCookieConsentRevealScript() {
	const { version } = getSiteConfig();

	return /* html */ `<script src="/cookie-consent.js${buildAssetQuery(version.JS)}"></script>`;
}

export { renderCookieConsent };
