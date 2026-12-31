/// <reference path="../../types/index.d.ts" />

import { getEmailLink } from '#core/common/lib/get-email-link.js';

/** @type {string} */
const DEFAULT_MAILTO_CONTACT_LABEL = 'Свяжитесь с разработчиком';

/** @type {(linkClassName: string) => string} */
function renderLinkClassAttribute(linkClassName) {
	return linkClassName ? ` class="${linkClassName}"` : '';
}

/**
 * Контакт с согласием в одну строку. `linkClassName` получает каждый якорь фрагмента —
 * и контакт, и «Политику…», иначе классом не закрасить блок целиком без селектора по тегу.
 * @type {(options: MailtoContactOptions) => string}
 */
function renderMailtoContactWithPrivacy({
	body,
	contactLabel = DEFAULT_MAILTO_CONTACT_LABEL,
	linkClassName = '',
	subject,
}) {
	const emailLink = getEmailLink({ body, subject });
	const linkClassAttribute = renderLinkClassAttribute(linkClassName);

	return /* html */ `<a${linkClassAttribute} href="${emailLink}">${contactLabel}</a>. ${renderPrivacyMailtoConsent({ linkClassName })}`;
}

/**
 * Фрагмент согласия на обработку данных. Ссылка «Политики…» принимает класс: издание
 * стилизует якоря своего блока своим элементом, а селектором по тегу внутри блока —
 * нарушение инкапсуляции БЭМ (правило «вложенных тегов» сторожа `registerCssStructureTests`).
 * @type {(options?: PrivacyMailtoConsentOptions) => string}
 */
function renderPrivacyMailtoConsent({ linkClassName = '' } = {}) {
	const linkClassAttribute = renderLinkClassAttribute(linkClassName);

	return /* html */ `Отправляя письмо, вы соглашаетесь с <a${linkClassAttribute} href="/privacy">Политикой обработки персональных данных</a>.`;
}

export { DEFAULT_MAILTO_CONTACT_LABEL, renderMailtoContactWithPrivacy, renderPrivacyMailtoConsent };
