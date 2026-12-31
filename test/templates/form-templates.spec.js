import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { renderFormErrors } from '#core/common/templates/form-errors.js';
import { renderSelect } from '#core/common/templates/select.js';
import { renderTextarea } from '#core/common/templates/textarea.js';

describe('Общее/Form templates', () => {
	test('renderSelect рендерит required label и options', () => {
		const markup = renderSelect({
			isRequired: true,
			label: 'Тег',
			name: 'tagId',
			options: [{ id: 1, title: 'Лимон' }],
			selectedValues: [1],
		});

		assert.match(markup, /class="form-group__label _required"/);
		assert.match(markup, /selected/);
		assert.match(markup, />[\s\S]*Лимон[\s\S]*<\/option>/);
	});

	test('renderTextarea рендерит editor и data-article', () => {
		const markup = renderTextarea({
			isArticle: true,
			isRequired: true,
			label: 'Текст',
			name: 'content',
			value: '<p>hi</p>',
		});

		assert.match(markup, /data-component="editor"/);
		assert.match(markup, /data-article/);
		assert.match(markup, /<textarea[\s\S]*required/);
	});

	test('метки обоих полей держат один элемент блока', () => {
		// Класс метки — контракт с CSS издания: `.form-group__label` красит её своим классом,
		// а селектор по тегу внутри блока ломает инкапсуляцию БЭМ. Разметку собирает `renderFormLabel`,
		// но контракт судится выдачей обоих полей и обоих состояний `isRequired` — у обязательного
		// поля к элементу добавляется утилитарный `_required`. Шаблон, свернувший метку в свою
		// строку или не передавший `isRequired`, роняет проверку.
		const optionalSelect = renderSelect({ isRequired: false, label: 'Тег', name: 'tagId', options: [] });
		const requiredSelect = renderSelect({ isRequired: true, label: 'Тег', name: 'tagId', options: [] });
		const optionalTextarea = renderTextarea({ isRequired: false, label: 'Текст', name: 'content' });
		const requiredTextarea = renderTextarea({ isRequired: true, label: 'Текст', name: 'content' });

		for (const markup of [optionalSelect, requiredSelect, optionalTextarea, requiredTextarea]) {
			assert.match(markup, /<label class="form-group__label(?: _required)?" for="(tagId|content)">/u);
		}

		assert.doesNotMatch(optionalSelect, /_required/u);
		assert.doesNotMatch(optionalTextarea, /_required/u);
		assert.match(requiredSelect, /class="form-group__label _required"/u);
		assert.match(requiredTextarea, /class="form-group__label _required"/u);
	});

	test('поле без метки остаётся без label и без id', () => {
		// `for` указывает на `id` контроля, поэтому оба появляются вместе: полю, которому
		// метку не просили, машинный `id` не выдаётся.
		const markup = renderTextarea({ isRequired: true, name: 'content' });

		assert.doesNotMatch(markup, /<label/u);
		assert.doesNotMatch(markup, /id="content"/u);
		assert.match(markup, /<textarea[\s\S]*name="content"/u);
	});

	test('renderFormErrors рендерит список ошибок', () => {
		const markup = renderFormErrors(['Ошибка 1', 'Ошибка 2']);

		assert.match(markup, /<ul class="_error">/);
		assert.match(markup, /<li>Ошибка 1<\/li>/);
		assert.match(markup, /<li>Ошибка 2<\/li>/);
	});
});
