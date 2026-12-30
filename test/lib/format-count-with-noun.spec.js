import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { formatCountWithNoun } from '#core/common/lib/format-count-with-noun.js';

const FORMS = ['произведение', 'произведения', 'произведений'];

/** Разделитель — неразрывный пробел, литералом по конвенции юникода в core. */
const NBSP = ' ';

describe('Общее/format-count-with-noun', () => {
	test('1 и числа на 1 (кроме 11) — первая форма', () => {
		assert.strictEqual(formatCountWithNoun(1, FORMS), `1${NBSP}произведение`);
		assert.strictEqual(formatCountWithNoun(21, FORMS), `21${NBSP}произведение`);
		assert.strictEqual(formatCountWithNoun(101, FORMS), `101${NBSP}произведение`);
	});

	test('2-4 и числа на 2-4 (кроме 12-14) — вторая форма', () => {
		assert.strictEqual(formatCountWithNoun(2, FORMS), `2${NBSP}произведения`);
		assert.strictEqual(formatCountWithNoun(4, FORMS), `4${NBSP}произведения`);
		assert.strictEqual(formatCountWithNoun(24, FORMS), `24${NBSP}произведения`);
		// Согласование по последнему числительному: «сорок три произведения».
		assert.strictEqual(formatCountWithNoun(43, FORMS), `43${NBSP}произведения`);
	});

	test('0, 5-9 и десятки — третья форма', () => {
		assert.strictEqual(formatCountWithNoun(0, FORMS), `0${NBSP}произведений`);
		assert.strictEqual(formatCountWithNoun(5, FORMS), `5${NBSP}произведений`);
		assert.strictEqual(formatCountWithNoun(45, FORMS), `45${NBSP}произведений`);
		assert.strictEqual(formatCountWithNoun(100, FORMS), `100${NBSP}произведений`);
	});

	test('исключения второго десятка — третья форма', () => {
		assert.strictEqual(formatCountWithNoun(11, FORMS), `11${NBSP}произведений`);
		assert.strictEqual(formatCountWithNoun(12, FORMS), `12${NBSP}произведений`);
		assert.strictEqual(formatCountWithNoun(14, FORMS), `14${NBSP}произведений`);
	});

	test('между числом и формой — неразрывный пробел', () => {
		const label = formatCountWithNoun(45, FORMS);

		assert.ok(label.includes(NBSP), 'разделитель неразрывный');
		assert.ok(!label.includes(' '), 'обычного пробела в подписи нет');
	});

	test('словарь форм остаётся у вызывающего', () => {
		assert.strictEqual(formatCountWithNoun(3, ['год', 'года', 'лет']), `3${NBSP}года`);
	});
});
