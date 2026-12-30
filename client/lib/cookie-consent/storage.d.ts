/// <reference path="../../../types/index.d.ts" />

declare function clearConsent(): void;
declare function readConsent(): CookieConsentValue | undefined;
declare function writeConsent(value: CookieConsentValue): void;

export { clearConsent, readConsent, writeConsent };
