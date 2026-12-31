/// <reference path="../../types/index.d.ts" />

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import { collectNamingViolations, registerNamingTests } from '#core/test-helpers/naming-tests.js';

const BROKEN_SOURCE = /* js */ `const CARD_MARKUP = /* html */ \`<div class="card"></div>\`;

const CLASS_PATTERN = /class="([^"]*)"/u;

/** @type {(value: string) => string} */
function workClass(value) {
	return value.replace(CLASS_PATTERN, 'card');
}
`;

const CLEAN_SOURCE = /* js */ `const CARD_TEMPLATE = /* html */ \`<div class="card"></div>\`;

const CLASS_REGEXP = /class="([^"]*)"/u;

/** @type {(value: string) => string} */
function formatClass(value) {
	return value.replace(CLASS_REGEXP, 'card');
}
`;

// Спека издания: разметка без суффикса и имя функции вне конвенции. `Template` по умолчанию
// не читает `test/`, две остальные проверки читают его на общих основаниях.
const SPEC_SOURCE = /* js */ `const PLATE_REGEXP = /<div>(.*)<\/div>/u;

/** @type {(value: string) => string} */
function plateMarkup(value) {
	return value.replace(PLATE_REGEXP, 'plate');
}

const plate = /* html */ \`<div class="plate"></div>\`;
`;

/** @param {string} name @param {string} source @param {string} [relativePath] @returns {string} */
function createTree(name, source, relativePath = path.join('app', 'common', 'lib', 'card.js')) {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), `site-core-naming-tests-${name}-`));
	const filePath = path.join(root, relativePath);

	fs.mkdirSync(path.dirname(filePath), { recursive: true });
	fs.writeFileSync(filePath, source);

	return root;
}

/** Имена находок по suite — чтобы сравнение включало и число проверок, и их состав.
 * @param {NamingSuite[]} suites @returns {string[][]} */
function listViolationNames(suites) {
	return suites.map(({ violations }) => violations.map((violation) => violation.name ?? ''));
}

const cleanRoot = createTree('clean', CLEAN_SOURCE);

after(() => {
	fs.rmSync(cleanRoot, { force: true, recursive: true });
});

describe('Тест-хелперы/naming-tests', () => {
	// Фабрика регистрирует проверки на себе: чистое дерево проходит все три правила.
	registerNamingTests({ root: cleanRoot, suite: 'Тест-хелперы/naming-tests/чистое дерево' });

	test('нарушения собираются по трём проверкам', () => {
		const root = createTree('broken', BROKEN_SOURCE);

		try {
			assert.deepEqual(
				collectNamingViolations({ root }).map(({ title, violations }) => [
					violations.map((violation) => violation.name),
					title.length > 0,
				]),
				[
					[['workClass'], true],
					[['CLASS_PATTERN'], true],
					[['CARD_MARKUP'], true],
				],
			);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('глаголы хоста дополняют список ядра, а не заменяют его', () => {
		const root = createTree('verbs', BROKEN_SOURCE);

		try {
			const [functionSuite] = collectNamingViolations({ root, verbs: ['work'] });

			assert.deepEqual(functionSuite.violations, []);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('проверка `Template` снимает спеки по умолчанию, две остальные — нет', () => {
		const root = createTree('spec', SPEC_SOURCE, path.join('test', 'plate.spec.js'));

		try {
			assert.deepEqual(listViolationNames(collectNamingViolations({ root })), [['plateMarkup'], [], []]);
			assert.deepEqual(listViolationNames(collectNamingViolations({ root, templateSkippedDirs: [] })), [
				['plateMarkup'],
				[],
				['plate'],
			]);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});
});
