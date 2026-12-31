import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { prepareText } from '#core/server/lib/prepare-text.js';

describe('Сервер/prepare-text', () => {
	test('Убирает script-теги из html', () => {
		const result = prepareText('<script>alert(1)</script><p>Текст</p>');

		assert.doesNotMatch(result, /script/i);
		assert.match(result, /Текст/);
	});

	test('Добавляет rel noopener noreferrer ссылкам с target=_blank', () => {
		const result = prepareText('<a href="https://example.com" target="_blank">Ссылка</a>');

		assert.match(result, /rel="noopener noreferrer"/);
	});

	test('Возвращает простой текст, когда clearTags истинно', () => {
		const result = prepareText('<p>Текст <strong>рецепта</strong></p>', true);

		assert.strictEqual(result, 'Текст рецепта');
	});
});
