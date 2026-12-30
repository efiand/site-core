import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { quoteText } from '#core/common/lib/quote-text.js';

describe('Общее/quote-text', () => {
	test('текст без кавычек обрамляется ёлочками', () => {
		assert.strictEqual(quoteText('Лжекорифеям'), '«Лжекорифеям»');
		assert.strictEqual(quoteText('Какая красивая осень!'), '«Какая красивая осень!»');
	});

	test('концевые знаки остаются внутри кавычек', () => {
		assert.strictEqual(quoteText('Закружились листья над рекою…'), '«Закружились листья над рекою…»');
	});

	test('уже обрамлённый текст не кавычится повторно', () => {
		assert.strictEqual(quoteText('«Времена года»'), '«Времена года»');
		assert.strictEqual(quoteText('“Latenz”'), '“Latenz”');
		assert.strictEqual(quoteText('"Сорок сороков"'), '"Сорок сороков"');
	});

	test('кавычки внутри строки не считаются обрамлением', () => {
		assert.strictEqual(quoteText('Песня "Осенняя"'), '«Песня "Осенняя"»');
	});

	test('пробелы по краю снимаются перед обрамлением', () => {
		assert.strictEqual(quoteText('  Осень  '), '«Осень»');
		assert.strictEqual(quoteText('  «Осень»  '), '«Осень»');
	});

	test('пустой текст остаётся пустым', () => {
		assert.strictEqual(quoteText(''), '');
		assert.strictEqual(quoteText('   '), '');
	});
});
