import { getSiteConfig } from '#core/common/lib/site-config.js';

/** @type {(pathname?: string, requestPathname?: string) => string[]} */
function getCookieConsentPathCandidates(pathname = '', requestPathname = '') {
	return [...new Set([requestPathname, pathname].filter(Boolean))];
}

/** @type {(pathname?: string, requestPathname?: string) => boolean} */
function isExcludedCookieConsentPath(pathname = '', requestPathname = '') {
	const candidates = getCookieConsentPathCandidates(pathname, requestPathname);

	if (candidates.some((candidate) => candidate.startsWith('/__'))) {
		return true;
	}

	const { excludePathnamePrefixes = [] } = getSiteConfig().cookieConsent ?? {};

	if (!excludePathnamePrefixes.length) {
		return false;
	}

	return candidates.some((candidate) => excludePathnamePrefixes.some((prefix) => candidate.startsWith(prefix)));
}

export { getCookieConsentPathCandidates, isExcludedCookieConsentPath };
