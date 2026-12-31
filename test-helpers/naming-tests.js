/// <reference path="../types/index.d.ts" />

import { describe, test } from 'node:test';
import { checkFunctionNaming, checkRegexpNaming, checkTemplateSuffix } from '../tools/lib/check-naming.js';
import { assertNoLintViolations } from './lint-asserts.js';

const DEFAULT_TEMPLATE_SKIPPED_DIRS = ['test'];

/**
 * Собирает нарушения именования дерева вызывающей стороны — по списку, готовому для
 * `describe` / `test`. Нужен хосту, а не только `lint-static-check`: собственный CI хоста
 * запускает `npm test`, а линтер — нет, иначе нарушение всплывало бы только на локальном
 * pre-commit.
 * @param {NamingTestsOptions} [options] @returns {NamingSuite[]} */
function collectNamingViolations(options = {}) {
	const { root = '.', skippedDirs = [], templateSkippedDirs = DEFAULT_TEMPLATE_SKIPPED_DIRS, verbs = [] } = options;

	// Глаголы ядра дополняются, а не заменяются: список собран под одно дерево, и слова вроде
	// `keep` или `measure` отсутствуют в нём не потому, что нарушают конвенцию.
	return [
		{
			title: 'имя функции начинается с глагола и не кончается предлогом',
			violations: checkFunctionNaming(root, { skippedDirs, verbs }),
		},
		{
			title: 'регулярное выражение держит суффикс _REGEXP',
			violations: checkRegexpNaming(root, { skippedDirs }),
		},
		{
			// Значения в спеках — готовые страницы, названные по смыслу (`html`, `plate`), и маркера
			// `/* html */` в них нет, поэтому `Template` свой каталог снимает по умолчанию; остальные
			// проверки читают тесты на общих основаниях.
			title: 'фрагмент разметки держит суффикс Template',
			violations: checkTemplateSuffix(root, { skippedDirs: [...skippedDirs, ...templateSkippedDirs] }),
		},
	];
}

/**
 * Регистрирует проверки именования кода дерева вызывающей стороны.
 * @param {NamingTestsOptions} [options] @returns {void} */
function registerNamingTests(options = {}) {
	const { suite = 'Проект/именование кода' } = options;

	describe(suite, () => {
		for (const { title, violations } of collectNamingViolations(options)) {
			test(title, () => {
				assertNoLintViolations(violations, title);
			});
		}
	});
}

export { collectNamingViolations, registerNamingTests };
