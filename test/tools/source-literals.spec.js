import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { REGEXP_BODY_REGEXP, isRegexpPosition, maskLiterals } from '../../tools/lib/source-literals.js';

describe('Инструменты/source-literals', () => {
	test('isRegexpPosition различает границу значения и операнд', () => {
		assert.equal(isRegexpPosition('return '), true);
		assert.equal(isRegexpPosition('value.replace('), true);
		assert.equal(isRegexpPosition('typeof '), true);
		assert.equal(isRegexpPosition('width '), false);
		assert.equal(isRegexpPosition("'текст'"), false);
	});

	test('maskLiterals сохраняет длину и переводы строк', () => {
		const source = `// комментарий с 'кавычкой
/* блочный
   комментарий */
const TEXT = 'стол и стул';
const TEMPLATE = \`шаблон \${TEXT} ещё\`;
`;
		const masked = maskLiterals(source, { blankRegexps: true });

		assert.equal(masked.length, source.length);
		assert.equal(masked.split('\n').length, source.split('\n').length);
	});

	test('maskLiterals гасит комментарии и содержимое литералов, оставляя кавычки', () => {
		const source = `// комментарий
/* бло
   ковый */
const TEXT = 'стол';
const TEMPLATE = \`шаблон\`;
`;
		const masked = maskLiterals(source, { blankRegexps: true });

		assert.equal(masked.includes('комментарий'), false);
		assert.equal(masked.includes('стол'), false);
		assert.equal(masked.includes('шаблон'), false);
		// Кавычки остаются на месте: проверка имён читает значение как строковое.
		assert.equal(masked.match(/'/gu)?.length, 2);
		assert.equal(masked.match(/`/gu)?.length, 2);
		// Перевод строки внутри блочного комментария сохраняется: по нему считают номер строки отчёта.
		assert.match(masked.split('\n')[1] ?? '', /^ +$/u);
	});

	test('maskLiterals без blankRegexps сохраняет тело регулярного литерала', () => {
		const source = `const QUOTE_REGEXP = /['"]/gu;
const TEXT = 'стол';
`;

		assert.ok(maskLiterals(source).includes('/[\'"]/gu'));

		const blanked = maskLiterals(source, { blankRegexps: true });
		// Литерал погашен целиком, кавычка из класса символов не открывает строку.
		assert.equal(blanked.includes('['), false);
		assert.equal(blanked.includes('стол'), false);
		assert.equal(blanked.match(/'/gu)?.length, 2);
	});

	test('maskLiterals не принимает деление за регулярный литерал', () => {
		const source = 'const HALF = width / 2;\n';

		assert.equal(maskLiterals(source, { blankRegexps: true }), source);
	});

	test('REGEXP_BODY_REGEXP читает слэш и кавычку внутри класса символов', () => {
		assert.equal(REGEXP_BODY_REGEXP.exec('/[a/b]/gu rest')?.[0], '/[a/b]/gu');
		assert.equal(REGEXP_BODY_REGEXP.exec('/["\']/gu rest')?.[0], '/["\']/gu');
		assert.equal(REGEXP_BODY_REGEXP.exec('/class="([^"]*)"/u rest')?.[0], '/class="([^"]*)"/u');
	});
});
