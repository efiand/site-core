import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { normalizeDatetime, truncateDatetime } from '#core/common/lib/normalize-datetime.js';

describe('Общее/normalize-datetime', () => {
	test('normalizeDatetime сохраняет date-only YYYY-MM-DD', () => {
		assert.equal(normalizeDatetime('2026-06-09'), '2026-06-09');
	});

	test('normalizeDatetime сохраняет полный ISO', () => {
		assert.equal(normalizeDatetime('2026-06-09T12:00:00.000Z'), '2026-06-09T12:00:00.000Z');
	});

	test('normalizeDatetime нормализует формат БД', () => {
		assert.equal(normalizeDatetime('2026-06-09 14:30:00'), '2026-06-09T14:30:00');
	});

	test('truncateDatetime с точностью «день» оставляет значение как есть', () => {
		assert.equal(truncateDatetime('2026-06-09'), '2026-06-09');
		assert.equal(truncateDatetime('2026-06-09 14:30:00'), '2026-06-09T14:30:00');
		assert.equal(truncateDatetime('2026-06-09T14:30:00', 'day'), '2026-06-09T14:30:00');
	});

	test('truncateDatetime снимает незаполненный месяц и день', () => {
		assert.equal(truncateDatetime('1994-01-01', 'month'), '1994-01');
		assert.equal(truncateDatetime('1994-01-01', 'year'), '1994');
		assert.equal(truncateDatetime('1994-06-12', 'year'), '1994');
	});

	test('truncateDatetime усекает и ISO с временем', () => {
		assert.equal(truncateDatetime('2026-06-09T14:30:00.000Z', 'month'), '2026-06');
		assert.equal(truncateDatetime('2026-06-09T14:30:00.000Z', 'year'), '2026');
	});

	test('truncateDatetime даёт пустую строку на входе не-дата', () => {
		assert.equal(truncateDatetime('весна 1994', 'year'), '');
		assert.equal(truncateDatetime('', 'year'), '');
	});
});
