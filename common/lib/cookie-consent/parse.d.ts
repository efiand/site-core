declare function hasConsentCookie(cookieHeader: string, cookieName: string): boolean;

declare function normalizeConsentValue(rawValue: string): string;

declare function parseConsentCookie(cookieHeader: string, cookieName: string): CookieConsentValue | undefined;

declare function renderHasConsentCookieInlineHelper(): string;

export { hasConsentCookie, normalizeConsentValue, parseConsentCookie, renderHasConsentCookieInlineHelper };
