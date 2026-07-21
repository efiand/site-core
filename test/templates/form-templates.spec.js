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

		assert.match(markup, /class="_required"/);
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

	test('renderFormErrors рендерит список ошибок', () => {
		const markup = renderFormErrors(['Ошибка 1', 'Ошибка 2']);

		assert.match(markup, /<ul class="_error">/);
		assert.match(markup, /<li>Ошибка 1<\/li>/);
		assert.match(markup, /<li>Ошибка 2<\/li>/);
	});
});
