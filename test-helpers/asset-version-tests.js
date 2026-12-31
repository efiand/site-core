/// <reference path="../types/index.d.ts" />

import { describe, test } from 'node:test';
import {
	DEFAULT_LINKS,
	DEFAULT_REGISTRY_FILE,
	checkAssetVersion,
	readCommittedRegistry,
	readVersionRegistry,
} from '../tools/lib/check-asset-version.js';
import { assertNoLintViolations } from './lint-asserts.js';

const DEFAULT_SUITE = 'Проект/кеш-бастинг ассетов';

/**
 * Собирает проверки счётчиков `version` дерева вызывающей стороны — по списку, готовому для
 * `describe` / `test`, и по одному тесту на ключ: в отчёте должно быть видно, какой счётчик
 * двигается не так, а не только то, что дельта не равна единице. Нужна хосту, а не
 * `lint-static-check`: у ядра ни реестра, ни коммита HEAD с ним нет.
 * @param {AssetVersionTestsOptions} [options] @returns {AssetVersionSuite[]} */
function collectAssetVersionViolations(options = {}) {
	const { links = {}, registryFile = DEFAULT_REGISTRY_FILE, root = '.' } = options;

	if (!readCommittedRegistry(root, registryFile) || readVersionRegistry(root, registryFile).length === 0) {
		// Тест регистрируется пропущенным, а не снятым: молчание дерева, где сравнивать не с чем,
		// не должно читаться как «проверка прошла».
		return [
			{
				skip: `реестра \`version\` нет в HEAD или в рабочем дереве (${registryFile})`,
				title: 'счётчики version относительно HEAD',
				violations: [],
			},
		];
	}

	const violations = checkAssetVersion(root, { links, registryFile });

	return Object.keys({ ...DEFAULT_LINKS, ...links })
		.sort()
		.map((key) => ({
			title: `${key}: дельта относительно HEAD — 0 или 1`,
			violations: violations.filter((violation) => violation.name === key),
		}));
}

/**
 * Регистрирует проверки счётчиков `version` дерева вызывающей стороны.
 * @param {AssetVersionTestsOptions} [options] @returns {void} */
function registerAssetVersionTests(options = {}) {
	const { suite = DEFAULT_SUITE } = options;

	describe(suite, () => {
		for (const { skip, title, violations } of collectAssetVersionViolations(options)) {
			test(title, skip ? { skip } : {}, () => {
				assertNoLintViolations(violations, title);
			});
		}
	});
}

export { collectAssetVersionViolations, registerAssetVersionTests };
