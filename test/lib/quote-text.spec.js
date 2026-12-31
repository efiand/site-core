import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { quoteText } from '#core/common/lib/quote-text.js';

describe('Общее/quote-text', () => {
	test('текст без кавычек обрамляется ёлочками', () => {
		assert.strictEqual(quoteText('Подорожник'), '«Подорожник»');
		assert.strictEqual(quoteText('Какая длинная зима!'), '«Какая длинная зима!»');
	});

	test('концевые знаки остаются внутри кавычек', () => {
		assert.strictEqual(quoteText('Опустился туман над лугом…'), '«Опустился туман над лугом…»');
	});

	test('уже обрамлённый текст не кавычится повторно', () => {
		assert.strictEqual(quoteText('«Утро в поле»'), '«Утро в поле»');
		assert.strictEqual(quoteText('“Latenz”'), '“Latenz”');
		assert.strictEqual(quoteText('"Двенадцать мостов"'), '"Двенадцать мостов"');
	});

	test('кавычки внутри строки не считаются обрамлением', () => {
		assert.strictEqual(quoteText('Цикл "Утро в поле"'), '«Цикл "Утро в поле"»');
	});

	test('пробелы по краю снимаются перед обрамлением', () => {
		assert.strictEqual(quoteText('  Овраг  '), '«Овраг»');
		assert.strictEqual(quoteText('  «Овраг»  '), '«Овраг»');
	});

	test('пустой текст остаётся пустым', () => {
		assert.strictEqual(quoteText(''), '');
		assert.strictEqual(quoteText('   '), '');
	});
});
