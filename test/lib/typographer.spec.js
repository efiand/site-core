import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import Typograf from 'typograf';
import { createTypographer } from '#core/common/lib/typographer.js';

// @ts-expect-error — под `nodenext` дефолтный импорт CJS-пакета typograf — namespace без конструктора.
const DEFAULT = new Typograf({ locale: ['ru', 'en-US'] });
const NBSP = '\u00a0';

describe('Общее/typographer', () => {
	test('число склеивается с идущим за ним словом', () => {
		// `common/nbsp/afterNumber` в typograf выключен по умолчанию — ядро его включает.
		assert.equal(DEFAULT.execute('Купить 5 штук'), 'Купить 5 штук');
		assert.equal(createTypographer().execute('Купить 5 штук'), `Купить 5${NBSP}штук`);
	});

	test('повторные восклицательные знаки остаются авторскими', () => {
		// `ru/punctuation/exclamation` схлопывает «!!» в «!» — в художественном тексте это интонация.
		assert.equal(DEFAULT.execute('Да!! И ещё!!!'), `Да! И${NBSP}ещё!!!`);
		assert.equal(createTypographer().execute('Да!! И ещё!!!'), `Да!! И${NBSP}ещё!!!`);
	});

	test('кавычка не переезжает внутрь ссылки', () => {
		// `common/punctuation/quoteLink` переносит кавычку за тег и ломает разметку шаблона.
		const html = '<a href="#">«привет»</a>';

		assert.equal(DEFAULT.execute(html), `«<a href="#">привет</a>»`);
		assert.equal(createTypographer().execute(html), html);
	});
});
