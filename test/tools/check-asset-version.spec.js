/// <reference path="../../types/index.d.ts" />

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import {
	checkAssetVersion,
	collectChangedFiles,
	formatAssetVersionViolations,
	parseVersionRegistry,
	readCommittedRegistry,
} from '../../tools/lib/check-asset-version.js';
import { createHostRegistryRepo } from '../fixtures/host-registry-repo.js';

describe('Инструменты/check-asset-version', () => {
	/** @type {string[]} */
	const tempRoots = [];

	after(() => {
		for (const root of tempRoots) {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	/**
	 * @param {{ committed?: Record<string, number> | null, links?: Record<string, readonly string[]>, pin?: string | null, registryFile?: string, staged?: boolean, touched?: string[], working: Record<string, number> }} options
	 * @returns {AssetVersionViolation[]} */
	function checkInRepo({ links, registryFile, ...repo }) {
		const { root } = createHostRegistryRepo(repo);

		tempRoots.push(root);

		return checkAssetVersion(root, { links, registryFile });
	}

	test('инкремент больше единицы за правку — нарушение', () => {
		const violations = checkInRepo({
			committed: { CSS: 1, JS: 1 },
			touched: ['src/client/css/common/global.css'],
			working: { CSS: 4, JS: 1 },
		});
		const [violation] = violations;

		assert.deepEqual(
			violations.map(({ name, rule }) => ({ name, rule })),
			[{ name: 'CSS', rule: 'over-bumped' }],
		);
		assert.equal(violation?.head, 1);
		assert.equal(violation?.working, 4);
		assert.match(violation?.detail ?? '', /инкремент — один на ключ за правку/u);
	});

	test('счётчик двинут без правки своих файлов — нарушение', () => {
		const violations = checkInRepo({
			committed: { CSS: 1, JS: 1 },
			working: { CSS: 2, JS: 1 },
		});

		assert.deepEqual(
			violations.map(({ name, rule }) => ({ name, rule })),
			[{ name: 'CSS', rule: 'unrelated-bump' }],
		);
		assert.match(violations[0]?.detail ?? '', /ни файлов ключа, ни пина site-core/u);
	});

	test('один инкремент на изменённый ключ — чисто', () => {
		const violations = checkInRepo({
			committed: { CSS: 1, JS: 1 },
			touched: ['src/client/css/common/global.css'],
			working: { CSS: 2, JS: 1 },
		});

		assert.deepEqual(violations, []);
	});

	test('новый файл издания считается правкой ключа', () => {
		const { root } = createHostRegistryRepo({
			committed: { CSS: 1, JS: 1 },
			touched: ['src/client/css/blocks/new-block.css'],
			working: { CSS: 2, JS: 1 },
		});

		tempRoots.push(root);

		// `git diff` отвечает только за отслеженные пути: без `ls-files --others` новый файл
		// блока остался бы невидим, и правка счётчика читалась бы как `unrelated-bump`.
		assert.deepEqual(collectChangedFiles(root), [
			'app/common/configure-site.js',
			'src/client/css/blocks/new-block.css',
		]);
		assert.deepEqual(checkAssetVersion(root), []);
	});

	test('правка, взятая в индекс, тоже судится', () => {
		const violations = checkInRepo({
			committed: { CSS: 1, JS: 1 },
			staged: true,
			touched: ['src/client/css/common/global.css'],
			working: { CSS: 4, JS: 1 },
		});

		// `git diff` без эталона сравнивает индекс с диском: на уже подготовленном к коммиту
		// дереве он молчал бы, и счётчик ушёл бы непроверенным.
		assert.deepEqual(
			violations.map(({ name, rule }) => ({ name, rule })),
			[{ name: 'CSS', rule: 'over-bumped' }],
		);
	});

	test('git не ответил — проверке не о чем судить', () => {
		const root = path.join(os.tmpdir(), 'site-core-asset-version-без-репозитория');

		// Пустой список вместо `null` читался бы как «правок нет», и случайный сбой git
		// обернулся бы нарушением там, где проверка обязана молчать.
		assert.equal(collectChangedFiles(root), null);
	});

	test('правка пина site-core — основание для инкремента', () => {
		// Пин попадает в URL ассета как `&core=`, и кеш на нём промахивается сам: счётчик на
		// таком коммите двинут не «на всякий случай».
		const violations = checkInRepo({
			committed: { CSS: 1, JS: 1 },
			pin: '1.16.0',
			working: { CSS: 2, JS: 1 },
		});

		assert.deepEqual(violations, []);
	});

	test('ключ без привязки к файлам — нарушение', () => {
		const violations = checkInRepo({
			committed: { CSS: 1, JS: 1, SW: 1 },
			touched: ['src/client/css/common/global.css'],
			working: { CSS: 2, JS: 1, SW: 2 },
		});

		// Новый `version.*` объявляется вместе с привязкой к файлам (§ «Кеш-бастинг (хосты)»),
		// иначе счётчик некому двигать.
		assert.deepEqual(
			violations.map(({ name, rule }) => ({ name, rule })),
			[{ name: 'SW', rule: 'unlinked-key' }],
		);
	});

	test('пустой список связей снимает ключ из проверки', () => {
		const violations = checkInRepo({
			committed: { CSS: 1, JS: 1 },
			links: { CSS: [] },
			working: { CSS: 5, JS: 1 },
		});

		assert.deepEqual(violations, []);
	});

	test('реестра в HEAD нет — проверка молчит', () => {
		const { root } = createHostRegistryRepo({
			committed: null,
			touched: ['src/client/css/common/global.css'],
			working: { CSS: 7, JS: 1 },
		});

		tempRoots.push(root);

		// Издание, которое ещё не заводило счётчики, держит их начальными: до первого коммита
		// с реестром сравнения просто нет.
		assert.equal(readCommittedRegistry(root, 'app/common/configure-site.js'), null);
		assert.deepEqual(checkAssetVersion(root), []);
	});

	test('реестра в рабочем дереве нет — проверка молчит', () => {
		const violations = checkInRepo({
			committed: { CSS: 1, JS: 1 },
			registryFile: 'app/common/site.js',
			touched: ['src/client/css/common/global.css'],
			working: { CSS: 2, JS: 1 },
		});

		assert.deepEqual(violations, []);
	});

	test('пример реестра в комментарии не читается как объявление', () => {
		// Границы блока ищутся по погашенному тексту: `version: {` из образца в JSDoc открыл бы
		// блок, который комментарий же и закрывает, — счётчик чтения оказался бы выдуманным.
		const source = `/**
 * Пример: version: {
 *\tCSS: 9,
 *}
 */
export function configureSite(config) {
\tsiteConfig = {
\t\t...config,
\t\tversion: {
\t\t\tCSS: 1,
\t\t},
\t};
}
`;
		const expectedLine = source.slice(0, source.indexOf('CSS: 1')).split('\n').length;

		assert.deepEqual(parseVersionRegistry(source), [{ line: expectedLine, name: 'CSS', value: 1 }]);
	});

	test('formatAssetVersionViolations возвращает пустую строку без нарушений', () => {
		assert.equal(formatAssetVersionViolations([]), '');
	});
});
