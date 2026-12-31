import assert from 'node:assert/strict';
import fs from 'node:fs';
import { after, describe, test } from 'node:test';
import { collectAssetVersionViolations, registerAssetVersionTests } from '#core/test-helpers/asset-version-tests.js';
import { createHostRegistryRepo } from '../_fixtures/host-registry-repo.js';

const cleanRepo = createHostRegistryRepo({
	committed: { CSS: 1, JS: 1 },
	touched: ['src/client/css/common/global.css'],
	working: { CSS: 2, JS: 1 },
});

after(() => {
	fs.rmSync(cleanRepo.root, { force: true, recursive: true });
});

describe('Тест-хелперы/asset-version-tests', () => {
	// Фабрика регистрирует проверки на себе: издание с одним инкрементом на изменённый ключ
	// проходит оба теста.
	registerAssetVersionTests({
		root: cleanRepo.root,
		suite: 'Тест-хелперы/asset-version-tests/издание с реестром',
	});

	test('нарушения раскладываются по ключам реестра', () => {
		const { root } = createHostRegistryRepo({ committed: { CSS: 1, JS: 1 }, working: { CSS: 4, JS: 2 } });

		try {
			// Файлов ключа правка не видела, а счётчик двинулся — по находке на каждый ключ,
			// и в отдельном тесте, чтобы в отчёте было имя ключа.
			assert.deepEqual(
				collectAssetVersionViolations({ root }).map(({ title, violations }) => [
					title,
					violations.map(({ rule }) => rule),
				]),
				[
					['CSS: дельта относительно HEAD — 0 или 1', ['unrelated-bump']],
					['JS: дельта относительно HEAD — 0 или 1', ['unrelated-bump']],
				],
			);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('дерева без реестра в HEAD хватает для пропуска, а не молчания', () => {
		const { root } = createHostRegistryRepo({ committed: null, working: { CSS: 7, JS: 1 } });

		try {
			const suites = collectAssetVersionViolations({ root });
			const [suite] = suites;

			assert.equal(suites.length, 1);
			assert.deepEqual(suite?.violations, []);
			assert.match(suite?.skip ?? '', /нет в HEAD или в рабочем дереве/u);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});
});
