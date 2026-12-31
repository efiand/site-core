import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { assertNoLintViolations, formatLintViolations } from '#core/test-helpers/lint-asserts.js';

describe('Тест-хелперы/lint-asserts', () => {
	test('нарушение именования печатается строкой file:line — имя (деталь)', () => {
		const [line] = formatLintViolations([
			{ detail: 'нет суффикса `_REGEXP`', file: 'app/lib/row.js', line: 7, name: 'CLASS_PATTERN' },
		]);

		assert.equal(line, 'app/lib/row.js:7 — CLASS_PATTERN (нет суффикса `_REGEXP`)');
	});

	test('у нарушения структуры на месте имени стоит правило', () => {
		const [line] = formatLintViolations([
			{ detail: '.other .a', file: 'css/blocks/a.css', line: 3, rule: 'own-block' },
		]);

		assert.equal(line, 'css/blocks/a.css:3 — own-block (.other .a)');
	});

	test('бросает на найденном нарушении и молчит на пустом списке', () => {
		assertNoLintViolations([], 'нарушений нет');

		assert.throws(
			() =>
				assertNoLintViolations(
					[{ detail: 'правило после @media', file: 'a.css', line: 2, rule: 'media-last' }],
					'media-last',
				),
			/media-last: a.css:2 — media-last \(правило после @media\)/u,
		);
	});
});
