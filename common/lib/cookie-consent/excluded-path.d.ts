/// <reference path="../../../types/index.d.ts" />

declare function getCookieConsentPathCandidates(pathname?: string, requestPathname?: string): string[];

declare function isExcludedCookieConsentPath(pathname?: string, requestPathname?: string): boolean;

export { getCookieConsentPathCandidates, isExcludedCookieConsentPath };
