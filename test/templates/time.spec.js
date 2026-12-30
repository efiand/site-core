import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { renderTimeTag } from '#core/common/templates/time.js';

describe('Общее/time', () => {
	test('renderTimeTag без date и text возвращает пустую строку', () => {
		assert.equal(renderTimeTag(), '');
		assert.equal(renderTimeTag({ date: null, text: '' }), '');
		assert.equal(renderTimeTag({ date: '   ', text: '   ' }), '');
	});

	test('renderTimeTag рендерит datetime и текст из date', () => {
		const markup = renderTimeTag({ date: '2026-06-09' });

		assert.equal(markup, '<time datetime="2026-06-09">09.06.2026</time>');
	});

	test('renderTimeTag берёт полный datetime из ISO и форматирует display по дате', () => {
		const markup = renderTimeTag({ date: '2026-06-09T12:00:00.000Z' });

		assert.equal(markup, '<time datetime="2026-06-09T12:00:00.000Z">09.06.2026</time>');
	});

	test('renderTimeTag нормализует datetime из формата БД', () => {
		const markup = renderTimeTag({ date: '2026-06-09 14:30:00' });

		assert.equal(markup, '<time datetime="2026-06-09T14:30:00">09.06.2026</time>');
	});

	test('renderTimeTag использует переданный text', () => {
		const markup = renderTimeTag({ date: '2026-06-12', text: '12 июня 2026' });

		assert.equal(markup, '<time datetime="2026-06-12">12 июня 2026</time>');
	});

	test('renderTimeTag рендерит text без date', () => {
		const markup = renderTimeTag({ text: 'без даты' });

		assert.equal(markup, '<time >без даты</time>');
	});

	test('renderTimeTag добавляет className', () => {
		const markup = renderTimeTag({ className: '_separated', date: '2026-06-09' });

		assert.equal(markup, '<time class="_separated" datetime="2026-06-09">09.06.2026</time>');
	});

	test('renderTimeTag снимает заполнитель дня с точностью «год»', () => {
		const markup = renderTimeTag({ date: '1994-01-01', precision: 'year' });

		assert.equal(markup, '<time datetime="1994">1994</time>');
	});

	test('renderTimeTag снимает заполнитель дня с точностью «месяц»', () => {
		const markup = renderTimeTag({ date: '2003-04-01', precision: 'month' });

		assert.equal(markup, '<time datetime="2003-04">апрель 2003</time>');
	});

	test('renderTimeTag усекает и ISO с временем', () => {
		const markup = renderTimeTag({ date: '2026-06-09T12:00:00.000Z', precision: 'month' });

		assert.equal(markup, '<time datetime="2026-06">июнь 2026</time>');
	});

	test('renderTimeTag сохраняет переданный text, усекая только datetime', () => {
		const markup = renderTimeTag({ date: '1994-01-01', precision: 'year', text: 'Декабрь 1994, Сестрорецк' });

		assert.equal(markup, '<time datetime="1994">Декабрь 1994, Сестрорецк</time>');
	});

	test('renderTimeTag оставляет неразобранную дату текстом без datetime', () => {
		const markup = renderTimeTag({ date: 'весна 1994' });

		assert.equal(markup, '<time >весна 1994</time>');
	});
});
