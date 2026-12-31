/// <reference path="../../types/index.d.ts" />

import { isExcludedCookieConsentPath } from '#core/common/lib/cookie-consent/excluded-path.js';
import { getSiteConfig } from '#core/common/lib/site-config.js';

/** @type {(counterId?: number) => number} */
function resolveYandexMetrikaCounterId(counterId) {
	return counterId ?? getSiteConfig().yandexMetrikaId;
}

/** @type {(options?: Pick<YandexMetrikaOptions, 'counterId' | 'pathname' | 'requestPathname'>) => boolean} */
function shouldIncludeYandexMetrika({ counterId, pathname = '', requestPathname = '' } = {}) {
	const yandexMetrikaId = counterId ?? getSiteConfig().yandexMetrikaId;

	return Boolean(yandexMetrikaId && !isExcludedCookieConsentPath(pathname, requestPathname));
}

export { resolveYandexMetrikaCounterId, shouldIncludeYandexMetrika };
