/// <reference path="../../types/index.d.ts" />

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
	checkFileSuiteTitles,
	checkSuiteLanguage,
	collectImportedNames,
	formatSuiteLanguageViolations,
} from '../../tools/lib/check-suite-language.js';

/** Корень ядра: спек лежит в `test/tools/`, ядро — двумя уровнями выше. */
const coreRoot = fileURLToPath(new URL('../..', import.meta.url));

/**
 * Фикстура собирается строками: заголовок проверки и есть тот текст, который гейт читает,
 * а экранирование в шаблонах spec'а отдало бы гейту не тот код, который видит программист.
 *
 * @param {readonly string[] | string} fixture @returns {SuiteLanguageViolation[]}
 */
function findViolations(fixture) {
	const source = `${typeof fixture === 'string' ? fixture : fixture.join('\n')}\n`;

	return checkFileSuiteTitles({ filePath: 'test/sample.spec.js', source });
}

describe('Инструменты/check-suite-language', () => {
	test('ловит латинский заголовок describe и test, русский пропускает', () => {
		const violations = findViolations([
			`describe('Client/Clear-shadows', () => {`,
			`\ttest('Removes shirt class', () => {});`,
			`\ttest('Снимает класс рубашки', () => {});`,
			'});',
		]);

		assert.deepEqual(
			violations.map(({ call, line, rule }) => [call, line, rule]),
			[
				['describe', 1, 'title-language'],
				['test', 2, 'title-language'],
			],
		);
		assert.match(violations[1]?.detail ?? '', /«Removes shirt class»/u);
	});

	test('вложенный describe с именем импортируемого экспорта разрешён', () => {
		const imported = [
			`import { ensureHostRuntimeDeps } from '../../tools/lib/postinstall.js';`,
			`describe('Инструменты/postinstall', () => {`,
			`\tdescribe('ensureHostRuntimeDeps', () => {`,
			`\t\ttest('Кейс', () => {});`,
			'\t});',
			'});',
		];

		assert.deepEqual(findViolations(imported), []);

		// То же имя без импорта — выдуманная метка, а не название проверяемого экспорта.
		const orphan = findViolations([
			`describe('Инструменты/postinstall', () => {`,
			`\tdescribe('ensureHostRuntimeDeps', () => {});`,
			'});',
		]);

		assert.deepEqual(
			orphan.map(({ call, line }) => [call, line]),
			[['describe', 2]],
		);
	});

	test('исключение не распространяется на кейсы, имена с заглавной буквы и данные', () => {
		const violations = findViolations([
			`import { DEFAULT_LINKS, createDeck } from '../../tools/lib/check-asset-version.js';`,
			`describe('Клиент/Колода', () => {`,
			`\ttest('createDeck', () => {});`,
			`\tdescribe('CreateDeck', () => {});`,
			`\tdescribe('DEFAULT_LINKS', () => {});`,
			'});',
		]);

		assert.deepEqual(
			violations.map(({ call, line, title }) => [call, line, title]),
			[
				['test', 3, 'createDeck'],
				['describe', 4, 'CreateDeck'],
				['describe', 5, 'DEFAULT_LINKS'],
			],
		);
	});

	test('модификаторы вызова читаются: test.serial, describe.only, it', () => {
		const violations = findViolations([
			`describe.only('Templates/Rules', () => {});`,
			`test.serial('Auth', () => {});`,
			`it('Loads script', () => {});`,
			`test.skip('Пропуск', () => {});`,
		]);

		assert.deepEqual(
			violations.map(({ call, line }) => [call, line]),
			[
				['describe', 1],
				['test', 2],
				['it', 3],
			],
		);
	});

	test('литерал заголовком не считается: строки фикстур и комментарии', () => {
		const violations = findViolations([
			`// describe('Latin', () => {});`,
			`const fixture = ["describe('Latin', () => {});"];`,
			`describe(`,
			`\t'Latin tail',`,
			'\t() => {},',
			');',
			`const re = /describe\\(/u;`,
			`const gap = 'после регулярного литерала';`,
		]);

		assert.deepEqual(
			violations.map(({ line, title }) => [line, title]),
			[[4, 'Latin tail']],
		);
	});

	test('комментарий между скобкой вызова и заголовком проверку не глушит', () => {
		const inline = findViolations([`describe(/* старый заголовок */ 'Templates/Rules', () => {});`]);

		assert.deepEqual(
			inline.map(({ call, line, title }) => [call, line, title]),
			[['describe', 1, 'Templates/Rules']],
		);

		// Комментарий кончается на `describe(`: если не-код не погашен, проверяющий прочитал
		// бы его как открывающий вызов и назвал бы не тот вызов.
		const multiline = findViolations([
			'test(',
			`\t// пример старого вызова: describe(`,
			`\t'Pages',`,
			'\t() => {},',
			');',
		]);

		assert.deepEqual(
			multiline.map(({ call, line, title }) => [call, line, title]),
			[['test', 3, 'Pages']],
		);
	});

	test('checkSuiteLanguage читает спеки test/, пути отдаёт относительными и сортированными', () => {
		const root = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-suite-language-'));

		try {
			fs.mkdirSync(path.join(root, 'test', 'client'), { recursive: true });
			fs.writeFileSync(path.join(root, 'test', 'client', 'a.spec.js'), `describe('Routes/Index', () => {});\n`);
			fs.writeFileSync(
				path.join(root, 'test', 'client', 'b.spec.js'),
				`import { initCards } from '../../src/client/init-cards.js';\n\ndescribe('Клиент/Карты', () => {\n\tdescribe('initCards', () => {});\n\ttest('Reveals card', () => {});\n});\n`,
			);
			// Не спек: модуль-фикстура с чужими заголовками внутри строк.
			fs.writeFileSync(
				path.join(root, 'test', 'fixtures.js'),
				`export const SOURCE = "describe('Latin', () => {});";\n`,
			);
			// Тоже не спек: модуль, который сам регистрирует сюиты, — вне проверяемого набора.
			fs.writeFileSync(
				path.join(root, 'test', 'legacy-titles.js'),
				`import { describe } from 'node:test';\n\ndescribe('Routes/Index', () => {});\n`,
			);

			assert.deepEqual(
				checkSuiteLanguage(root).map(({ file, line, title }) => [file, line, title]),
				[
					['test/client/a.spec.js', 1, 'Routes/Index'],
					['test/client/b.spec.js', 5, 'Reveals card'],
				],
			);
			assert.deepEqual(
				checkSuiteLanguage(root, { skippedDirs: ['client'] }).map(({ file }) => file),
				[],
			);
			assert.deepEqual(checkSuiteLanguage(path.join(root, 'test')), []);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('collectImportedNames снимает связку скобок и переименования', () => {
		const names = collectImportedNames(
			[
				`import assert from 'node:assert/strict';`,
				`import { after, describe as suite, test } from 'node:test';`,
				`import { getPageFromCache, recordPagesCache } from '#core/server/lib/pages-cache.js';`,
			].join('\n'),
		);

		assert.deepEqual([...names].sort(), ['after', 'getPageFromCache', 'recordPagesCache', 'suite', 'test']);
	});

	test('ядро проходит собственный гейт', () => {
		assert.deepEqual(
			checkSuiteLanguage(coreRoot).map(({ file, line }) => [file, line]),
			[],
		);
	});

	test('formatSuiteLanguageViolations пуст без находок и с заголовком иначе', () => {
		assert.equal(formatSuiteLanguageViolations([]), '');

		const report = formatSuiteLanguageViolations([
			{
				call: 'test',
				detail: 'заголовок «Auth» без кириллицы',
				file: 'test/integration/validate.spec.js',
				line: 58,
				rule: 'title-language',
				title: 'Auth',
			},
		]);

		assert.match(report, /^❌ error: check-suite-language/mu);
		assert.ok(
			report.includes('test/integration/validate.spec.js:58 — title-language: заголовок «Auth» без кириллицы'),
			report,
		);
	});
});
