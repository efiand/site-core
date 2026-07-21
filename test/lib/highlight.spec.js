import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { highlight } from '#core/common/lib/highlight.js';

describe('Общее/Highlight', () => {
	test('оборачивает совпадения в mark', () => {
		assert.equal(highlight('лимон и лайм', 'лим'), '<mark>лим</mark>он и лайм');
	});

	test('экранирует спецсимволы regex', () => {
		assert.equal(highlight('a.b', 'a.b'), '<mark>a.b</mark>');
	});

	test('без query возвращает исходный текст', () => {
		assert.equal(highlight('текст', ''), 'текст');
	});
});
