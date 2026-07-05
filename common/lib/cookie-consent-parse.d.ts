declare function parseConsentCookie(cookieHeader: string, cookieName: string): CookieConsentValue | undefined;

declare function hasConsentCookie(cookieHeader: string, cookieName: string): boolean;

declare function renderHasConsentCookieInlineHelper(): string;

export { hasConsentCookie, parseConsentCookie, renderHasConsentCookieInlineHelper };
