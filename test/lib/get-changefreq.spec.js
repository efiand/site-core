import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { getChangefreq } from '#core/common/lib/get-changefreq.js';

describe('Общее/get-changefreq', () => {
	test('Возвращает undefined без lastmod', () => {
		assert.strictEqual(getChangefreq(), undefined);
		assert.strictEqual(getChangefreq(''), undefined);
	});

	test('Возвращает daily для сегодняшней даты', () => {
		assert.strictEqual(getChangefreq(new Date().toISOString()), 'daily');
	});

	test('Возвращает weekly для lastmod три дня назад', () => {
		const lastmod = new Date(Date.now() - 3 * 86_400_000).toISOString();

		assert.strictEqual(getChangefreq(lastmod), 'weekly');
	});

	test('Возвращает monthly для lastmod две недели назад', () => {
		const lastmod = new Date(Date.now() - 14 * 86_400_000).toISOString();

		assert.strictEqual(getChangefreq(lastmod), 'monthly');
	});

	test('Возвращает yearly для lastmod полгода назад', () => {
		const lastmod = new Date(Date.now() - 180 * 86_400_000).toISOString();

		assert.strictEqual(getChangefreq(lastmod), 'yearly');
	});

	test('Возвращает undefined для lastmod старше года', () => {
		const lastmod = new Date(Date.now() - 400 * 86_400_000).toISOString();

		assert.strictEqual(getChangefreq(lastmod), undefined);
	});
});
