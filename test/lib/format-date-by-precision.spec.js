import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { formatDateByPrecision } from '#core/common/lib/format-date-by-precision.js';

describe('Общее/format-date-by-precision', () => {
	test('полный день — DD.MM.YYYY', () => {
		assert.strictEqual(formatDateByPrecision('2003-04-19'), '19.04.2003');
		assert.strictEqual(formatDateByPrecision('2003-04-19', 'day'), '19.04.2003');
	});

	test('точность «год» — только год, хотя день и месяц в строке есть', () => {
		assert.strictEqual(formatDateByPrecision('1975-01-01', 'year'), '1975');
		assert.strictEqual(formatDateByPrecision('1975-06-12', 'year'), '1975');
	});

	test('точность «месяц» — месяц назывным и год', () => {
		assert.strictEqual(formatDateByPrecision('1941-08-24', 'month'), 'август 1941');
		assert.strictEqual(formatDateByPrecision('2003-01-01', 'month'), 'январь 2003');
		assert.strictEqual(formatDateByPrecision('2003-12-31', 'month'), 'декабрь 2003');
	});

	test('неполная строка даёт свою точность без запроса', () => {
		assert.strictEqual(formatDateByPrecision('2003-04'), 'апрель 2003');
		assert.strictEqual(formatDateByPrecision('2003'), '2003');
		assert.strictEqual(formatDateByPrecision('2003-04', 'day'), 'апрель 2003');
		assert.strictEqual(formatDateByPrecision('2003', 'month'), '2003');
	});

	test('обрамляющие пробелы снимаются', () => {
		assert.strictEqual(formatDateByPrecision(' 2003-04-19 '), '19.04.2003');
	});

	test('пустой вход и вход не-дата дают пустой результат', () => {
		assert.strictEqual(formatDateByPrecision(''), '');
		assert.strictEqual(formatDateByPrecision('   '), '');
		assert.strictEqual(formatDateByPrecision('весна 1941', 'month'), '');
	});

	test('месяц вне календаря не печатает пустое имя', () => {
		assert.strictEqual(formatDateByPrecision('2003-13-01', 'month'), '2003');
		assert.strictEqual(formatDateByPrecision('2003-00-01', 'month'), '2003');
	});
});
