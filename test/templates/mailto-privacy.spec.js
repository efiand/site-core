import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { setSiteConfig } from '#core/common/lib/site-config.js';
import {
	DEFAULT_MAILTO_CONTACT_LABEL,
	renderMailtoContactWithPrivacy,
	renderPrivacyMailtoConsent,
} from '#core/common/templates/mailto-privacy.js';

describe('Общее/mailto-privacy', () => {
	beforeEach(() => {
		setSiteConfig({ email: 'test@example.com' });
	});

	afterEach(() => {
		setSiteConfig({ email: '', routes: {} });
	});

	test('renderPrivacyMailtoConsent ссылается на /privacy без своего класса', () => {
		const markup = renderPrivacyMailtoConsent();

		assert.match(markup, /^Отправляя письмо,/u);
		assert.match(markup, /<a href="\/privacy">Политикой обработки персональных данных<\/a>\.$/u);
		// Без запроса класс не ставится: лишнего класса в выдаче нет, а хостовый селектор
		// по тегу внутри блока живёт и на такой ссылке.
		assert.doesNotMatch(markup, /class="/u);
	});

	test('renderMailtoContactWithPrivacy собирает mailto из subject с дефолтной подписью', () => {
		const markup = renderMailtoContactWithPrivacy({ subject: 'Hello' });

		assert.match(markup, /href="mailto:test@example.com\?subject=Hello"/);
		assert.match(markup, new RegExp(DEFAULT_MAILTO_CONTACT_LABEL));
		assert.match(markup, /href="\/privacy"/);
	});

	test('renderMailtoContactWithPrivacy поддерживает кастомную подпись', () => {
		const markup = renderMailtoContactWithPrivacy({
			contactLabel: 'Написать',
			subject: 'Hello',
		});

		assert.match(markup, />Написать</);
	});

	test('класс ссылки получают оба якоря фрагмента', () => {
		// Издание стилизует ссылки своего блока элементом, а не тегом: селектор вида
		// `блок a` ломает инкапсуляцию БЭМ (правило «вложенных тегов» фабрики
		// `registerCssStructureTests`). Класс нужен обоим якорям — и контакту, и «Политике…»:
		// один без класса оставил бы блок раздетым ровно наполовину.
		const markup = renderMailtoContactWithPrivacy({
			linkClassName: 'promo__addition-link',
			subject: 'Hello',
		});

		assert.equal(markup.split('class="promo__addition-link"').length - 1, 2);
		assert.match(markup, /<a class="promo__addition-link" href="mailto:/u);
		assert.match(markup, /<a class="promo__addition-link" href="\/privacy"/u);
		// Голых якорей в запрошенном классе не остаётся.
		assert.doesNotMatch(markup, /<a href="/u);
	});

	test('согласие с классом совпадает с рендером ядра, кроме класса ссылки', () => {
		// Разница — ровно атрибут класса: проверка держит, что класс не уносит в согласие
		// что-нибудь ещё (порядок слов, подпись, точку) и что оба рендера говорят одной фразой.
		const plain = renderPrivacyMailtoConsent();
		const classed = renderPrivacyMailtoConsent({ linkClassName: 'promo__addition-link' });

		assert.equal(classed.replaceAll(' class="promo__addition-link"', ''), plain);
		assert.notEqual(classed, plain);
	});
});
