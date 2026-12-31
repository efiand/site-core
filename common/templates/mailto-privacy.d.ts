declare const DEFAULT_MAILTO_CONTACT_LABEL: string;

declare function renderMailtoContactWithPrivacy(options: MailtoContactOptions): string;

declare function renderPrivacyMailtoConsent(options?: PrivacyMailtoConsentOptions): string;

export { DEFAULT_MAILTO_CONTACT_LABEL, renderMailtoContactWithPrivacy, renderPrivacyMailtoConsent };
