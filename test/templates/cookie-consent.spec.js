import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { renderCookieConsentScriptSource } from '#core/common/lib/cookie-consent/script.js';
import { setSiteConfig } from '#core/common/lib/site-config.js';
import { renderCookieConsent } from '#core/common/templates/cookie-consent.js';

describe('Общее/cookie-consent', () => {
	beforeEach(() => {
		setSiteConfig({ yandexMetrikaId: 102299682 });
	});

	afterEach(() => {
		setSiteConfig({ yandexMetrikaId: 0 });
	});

	test('renderCookieConsent рендерит баннер с кнопками и ссылкой на privacy', () => {
		const markup = renderCookieConsent({ pathname: '/' });

		assert.match(markup, /class="cookie-consent"/);
		assert.match(markup, /data-cookie-consent-accept/);
		assert.match(markup, /data-cookie-consent-reject/);
		assert.match(markup, /href="\/privacy"/);
		assert.match(markup, /class="cookie-consent" role="dialog".*hidden>/);
		assert.match(markup, /data-cookie-consent-name="[^"]+"/);
		assert.match(markup, /<script src="\/cookie-consent\.js\?v=/);

		const bannerIndex = markup.indexOf('<div class="cookie-consent"');
		const scriptIndex = markup.indexOf('<script');
		assert.ok(bannerIndex > -1 && scriptIndex > bannerIndex, 'banner идёт перед reveal-скриптом');
	});

	test('renderCookieConsent без id счётчика — пустая строка', () => {
		setSiteConfig({ yandexMetrikaId: 0 });

		assert.equal(renderCookieConsent({ pathname: '/' }), '');
	});

	test('renderCookieConsent пропускает служебные маршруты под /__', () => {
		assert.equal(renderCookieConsent({ pathname: '/__/404' }), '');
	});

	test('renderCookieConsent пропускает excludePathnamePrefixes по requestPathname', () => {
		setSiteConfig({
			cookieConsent: { excludePathnamePrefixes: ['/manuscript'] },
			yandexMetrikaId: 102299682,
		});

		assert.equal(renderCookieConsent({ pathname: '/poem/1', requestPathname: '/manuscript/poem/1' }), '');
	});

	test('renderCookieConsent с cookieConsent.privacyHref подставляет кастомный href', () => {
		setSiteConfig({
			cookieConsent: { privacyHref: '/#privacy' },
			yandexMetrikaId: 102299682,
		});

		const markup = renderCookieConsent({ pathname: '/' });

		assert.match(markup, /href="\/#privacy"/);
		assert.doesNotMatch(markup, /href="\/privacy"/);
	});

	test('renderCookieConsent с showDelayMsByPathname добавляет data-атрибуты', () => {
		setSiteConfig({
			cookieConsent: {
				showDelayMsByPathname: {
					'/': 5200,
				},
				showDelayMsReducedMotionByPathname: {
					'/': 2000,
				},
			},
			yandexMetrikaId: 102299682,
		});

		const markup = renderCookieConsent({ pathname: '/' });

		assert.match(markup, /data-cookie-consent-show-delay="5200"/);
		assert.match(markup, /data-cookie-consent-show-delay-reduced="2000"/);
		assert.match(renderCookieConsentScriptSource(), /setTimeout\(showBanner, delayMs\)/);
	});
});
