/// <reference path="../types/index.d.ts" />

import { describe, test } from 'node:test';
import { ALL_CSS_STRUCTURE_RULES, checkCssStructure } from '../tools/lib/check-css-structure.js';
import { assertNoLintViolations } from './lint-asserts.js';

/**
 * Заголовок теста по идентификатору правила: правила объявляет ядро, поэтому и формулировки
 * проверок держит оно — хост выбирает набор, а не переписывает тексты.
 */
const RULE_TITLES = {
	'media-last': '@media идут в конце файла, правил верхнего уровня после них нет',
	'media-plain': 'запрос ширины пишется без типа носителя',
	'media-unique': 'каждый запрос @media в файле встречается один раз',
	'own-block': 'файл блока содержит только классы своего блока',
	'own-element': 'внутри блока нет селекторов по вложенному тегу',
};

/**
 * Дерево читается один раз, нарушения раскладываются по правилам. Неизвестный идентификатор в
 * `rules` — падение (`checkCssStructure` бросает), а не молча выключенная проверка: опечатка
 * выглядела бы как зелёный тест.
 * @param {CssStructureTestsOptions} [options] @returns {CssStructureSuite[]} */
function collectCssStructureViolations(options = {}) {
	const { allowedClasses = [], includeCoreFiles = false, root = '.', rules = ALL_CSS_STRUCTURE_RULES } = options;
	const violations = checkCssStructure(root, { allowedClasses, includeCoreFiles, rules });

	return rules.map((rule) => ({
		rule,
		title: RULE_TITLES[rule] ?? rule,
		violations: violations.filter((violation) => violation.rule === rule),
	}));
}

/**
 * Регистрирует проверки структуры CSS дерева вызывающей стороны.
 * @param {CssStructureTestsOptions} [options] @returns {void} */
function registerCssStructureTests(options = {}) {
	const { suite = 'Стили/структура файлов' } = options;

	describe(suite, () => {
		for (const { rule, title, violations } of collectCssStructureViolations(options)) {
			test(title, () => {
				assertNoLintViolations(violations, rule);
			});
		}
	});
}

export { collectCssStructureViolations, registerCssStructureTests };
