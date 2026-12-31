/// <reference path="../../types/index.d.ts" />

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import {
	ALL_LANG_MARKER_RULES,
	DEFAULT_LANG_MARKER_RULES,
	checkFileMarkers,
	checkLangMarkers,
	formatLangMarkerViolations,
	scanSourceBlocks,
} from '../../tools/lib/check-lang-markers.js';

/**
 * Фикстура собирается строками: внутри проверяемого исходника живут и кавычки, и обратные кавычки,
 * и `${`, а экранировать их в шаблоне spec'а — значило бы отдавать гейту не тот текст, который
 * читает программист.
 *
 * @param {readonly string[] | string} fixture @param {readonly string[]} [rules]
 * @returns {LangMarkerViolation[]}
 */
function findViolations(fixture, rules) {
	const source = `${typeof fixture === 'string' ? fixture : fixture.join('\n')}\n`;

	return checkFileMarkers({ filePath: 'sample.js', rules, source });
}

describe('Инструменты/check-lang-markers', () => {
	test('по умолчанию включены правила, записанные в конвенции', () => {
		assert.deepEqual(DEFAULT_LANG_MARKER_RULES, ['marker-template', 'markup-marker']);

		for (const rule of DEFAULT_LANG_MARKER_RULES) {
			assert.ok(ALL_LANG_MARKER_RULES.includes(rule), `${rule} отсутствует в наборе`);
		}
	});

	test('marker-template ловит маркер перед строкой и перед значением переменной', () => {
		const violations = findViolations([
			'const a = /* html */ "<p>x</p>";',
			'const b = /* html */ `<p>y</p>`;',
			'const c = /* css */ colorName;',
		]);

		assert.deepEqual(
			violations.map(({ line, rule }) => [line, rule]),
			[
				[1, 'marker-template'],
				[3, 'marker-template'],
			],
		);
		assert.match(violations[0]?.detail ?? '', /перед строкой/u);
		assert.match(violations[1]?.detail ?? '', /не перед шаблоном/u);
	});

	test('marker-template молчит, когда маркер стоит вплотную перед шаблоном', () => {
		const violations = findViolations(
			[
				'const a = /* html */ `<p>x</p>`;',
				'const b =',
				'\t/* html */',
				'\t`<p>y</p>`;',
				// biome-ignore lint/suspicious/noTemplateCurlyInString: фикстура, интерполяция внутри проверяемого кода
				'const c = /* html */ `<p>${value}</p>`;',
			],
			['marker-template'],
		);

		assert.deepEqual(violations, []);
	});

	test('markup-marker ловит шаблон с разметкой без маркера', () => {
		const violations = findViolations([
			'const a = `<p>x</p>`;',
			'const b = /* html */ `<p>y</p>`;',
			// biome-ignore lint/suspicious/noTemplateCurlyInString: фикстура, интерполяция внутри проверяемого кода
			'const c = `<div>${a}</div>`;',
		]);

		assert.deepEqual(
			violations.map(({ line, rule }) => [line, rule]),
			[
				[1, 'markup-marker'],
				[3, 'markup-marker'],
			],
		);
	});

	test('markup-marker не трогает шаблоны, где `<` не начинает тег', () => {
		const violations = findViolations(['const a = `<3 и >`;', 'const b = `x < y`;', 'const c = `a <b c`;']);

		assert.deepEqual(violations, []);
	});

	test('markup-marker не трогает источник паттерна `RegExp`', () => {
		const violations = findViolations([
			// biome-ignore lint/suspicious/noTemplateCurlyInString: фикстура, интерполяция внутри проверяемого кода
			'assert.doesNotMatch(xml, new RegExp(`<loc>${baseUrl}/`));',
			'assert.match(html, /* html */ `<p>x</p>`);',
			'assert.match(html, `<p>y</p>`);',
		]);

		assert.deepEqual(
			violations.map(({ line, rule }) => [line, rule]),
			[[3, 'markup-marker']],
		);
	});

	test('сканер пропускает тело регулярного литерала и не читает комментарий разметкой', () => {
		const blocks = scanSourceBlocks('const re = /[`]<a>/u;\n// <p>подсказка</p>\nconst a = "<b>x</b>";');

		assert.deepEqual(
			blocks.map(({ kind, text }) => [kind, text.startsWith('//')]),
			[
				['comment', true],
				['quoted', false],
			],
		);
	});

	test('сканер видит шаблон, вложенный в интерполяцию', () => {
		// biome-ignore lint/suspicious/noTemplateCurlyInString: фикстура, интерполяция внутри проверяемого кода
		const blocks = scanSourceBlocks('const a = `<p>${ `<b>x</b>` }</p>`;');

		assert.deepEqual(
			blocks.map(({ kind }) => kind),
			['template', 'template'],
		);
		assert.equal(blocks[1]?.text, '`<b>x</b>`');
	});

	test('маркер относится тому шаблону, перед которым стоит', () => {
		// biome-ignore lint/suspicious/noTemplateCurlyInString: фикстура, интерполяция внутри проверяемого кода
		assert.deepEqual(findViolations('const a = /* html */ `<p>${ /* html */ `<b>x</b>` }</p>`;'), []);

		// biome-ignore lint/suspicious/noTemplateCurlyInString: фикстура, интерполяция внутри проверяемого кода
		const violations = findViolations('const a = `<p>${ "<b>x</b>" }</p>`;');

		assert.deepEqual(
			violations.map(({ line, rule }) => [line, rule]),
			[[1, 'markup-marker']],
		);
	});

	test('checkLangMarkers отдаёт относительные пути, отсортированные по файлу и строке', () => {
		const root = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-lang-markers-'));

		try {
			fs.writeFileSync(path.join(root, 'bad.js'), 'const a = `<p>x</p>`;\nconst b = /* html */ "<b>y</b>";\n');
			fs.mkdirSync(path.join(root, 'nested'));
			fs.writeFileSync(path.join(root, 'nested', 'also-bad.js'), 'const c = `<i>z</i>`;\n');
			fs.writeFileSync(path.join(root, 'clean.js'), 'const d = /* html */ `<p>w</p>`;\n');

			assert.deepEqual(
				checkLangMarkers(root).map(({ file, line, rule }) => [file, line, rule]),
				[
					['bad.js', 1, 'markup-marker'],
					['bad.js', 2, 'marker-template'],
					['nested/also-bad.js', 1, 'markup-marker'],
				],
			);
			assert.deepEqual(
				checkLangMarkers(root, { skippedDirs: ['nested'] }).map(({ file }) => file),
				['bad.js', 'bad.js'],
			);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('checkLangMarkers бросает RangeError на неизвестное правило', () => {
		assert.throws(() => checkLangMarkers(process.cwd(), { rules: ['markup-mark'] }), RangeError);
	});

	test('formatLangMarkerViolations пуст без находок и с заголовком иначе', () => {
		assert.equal(formatLangMarkerViolations([]), '');

		const report = formatLangMarkerViolations([
			{ detail: 'деталь', file: 'sample.js', line: 7, rule: 'markup-marker' },
		]);

		assert.match(report, /^❌ error: check-lang-markers/mu);
		assert.ok(report.includes('sample.js:7 — markup-marker: деталь'), report);
	});
});
