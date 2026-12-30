import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import {
	checkChangelogReleaseSections,
	collectReleaseHeadings,
	collectSectionVersions,
	formatChangelogViolations,
	parseDiffHunks,
} from '../../tools/lib/check-changelog-release.js';

const PUBLISHED_CHANGELOG = /* markdown */ `# Changelog

## [1.2.3] - 2026-01-01

### Added

- bullet released

## [1.2.2] - 2025-12-31

### Fixed

- bullet older
`;

/** @param {{ packageVersion: string, workingChangelog: string }} options @returns {string} */
function createRepo({ packageVersion, workingChangelog }) {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-changelog-check-'));

	fs.writeFileSync(
		path.join(root, 'package.json'),
		`${JSON.stringify({ name: 'demo', version: packageVersion }, null, '\t')}\n`,
	);
	fs.writeFileSync(path.join(root, 'CHANGELOG.md'), PUBLISHED_CHANGELOG);
	runGitAsSpec(root, ['init', '-q', '-b', 'main']);
	runGitAsSpec(root, ['add', '--', 'CHANGELOG.md', 'package.json']);
	runGitAsSpec(root, ['commit', '-q', '-m', 'release']);
	runGitAsSpec(root, ['update-ref', 'refs/remotes/origin/main', 'HEAD']);
	fs.writeFileSync(path.join(root, 'CHANGELOG.md'), workingChangelog);

	return root;
}

/** @param {string} root @param {string[]} gitArgs */
function runGitAsSpec(root, gitArgs) {
	execFileSync('git', ['-c', 'user.name=spec', '-c', 'user.email=spec@example.com', ...gitArgs], {
		cwd: root,
		stdio: 'ignore',
	});
}

describe('Инструменты/check-changelog-release', () => {
	/** @type {string[]} */
	const tempRoots = [];

	after(() => {
		for (const root of tempRoots) {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	/** @param {{ packageVersion: string, workingChangelog: string }} options @returns {ReturnType<typeof checkChangelogReleaseSections>} */
	function checkInRepo(options) {
		const root = createRepo(options);

		tempRoots.push(root);

		return checkChangelogReleaseSections(root);
	}

	test('добавление в вышедшую секцию — нарушение', () => {
		const violations = checkInRepo({
			packageVersion: '1.2.3',
			workingChangelog: PUBLISHED_CHANGELOG.replace('- bullet released', '- bullet released\n- bullet late'),
		});
		const [violation] = violations;

		assert.equal(violations.length, 1);
		assert.equal(violation?.kind, 'released-section');
		assert.equal(violation?.version, '1.2.3');
	});

	test('секция готовящегося релиза — чисто', () => {
		const violations = checkInRepo({
			packageVersion: '1.2.4',
			workingChangelog: PUBLISHED_CHANGELOG.replace(
				'## [1.2.3]',
				'## [1.2.4] - 2026-01-02\n\n### Added\n\n- bullet pending\n\n## [1.2.3]',
			),
		});

		assert.deepEqual(violations, []);
	});

	test('новая секция без bump version — нарушение', () => {
		const violations = checkInRepo({
			packageVersion: '1.2.3',
			workingChangelog: PUBLISHED_CHANGELOG.replace(
				'## [1.2.3]',
				'## [1.3.0] - 2026-01-02\n\n### Added\n\n- bullet unbumped\n\n## [1.2.3]',
			),
		});
		const [violation] = violations;

		assert.equal(violation?.kind, 'unbumped-heading');
		assert.equal(violation?.version, '1.3.0');
	});

	test('правка строки в вышедшей секции — не нарушение', () => {
		const violations = checkInRepo({
			packageVersion: '1.2.3',
			workingChangelog: PUBLISHED_CHANGELOG.replace('- bullet released', '- bullet released — ссылка [foo.js](foo.js)'),
		});

		assert.deepEqual(violations, []);
	});

	test('вставка секции рядом с правкой вышедшей строки — не нарушение', () => {
		const violations = checkInRepo({
			packageVersion: '1.2.4',
			workingChangelog: PUBLISHED_CHANGELOG.replace('- bullet released', '- bullet released — правка').replace(
				'## [1.2.3]',
				'## [1.2.4] - 2026-01-02\n\n### Added\n\n- bullet pending\n\n## [1.2.3]',
			),
		});

		assert.deepEqual(violations, []);
	});

	test('без origin/main проверка молчит', () => {
		const root = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-changelog-check-'));

		tempRoots.push(root);
		fs.writeFileSync(path.join(root, 'package.json'), '{"name":"demo","version":"1.0.0"}\n');
		fs.writeFileSync(path.join(root, 'CHANGELOG.md'), PUBLISHED_CHANGELOG);

		assert.deepEqual(checkChangelogReleaseSections(root), []);
	});

	test('репозиторий без CHANGELOG.md молчит и в stderr', () => {
		const root = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-changelog-check-'));

		tempRoots.push(root);
		fs.writeFileSync(path.join(root, 'package.json'), '{"name":"host","version":"1.0.0"}\n');
		runGitAsSpec(root, ['init', '-q', '-b', 'main']);
		runGitAsSpec(root, ['add', '--', 'package.json']);
		runGitAsSpec(root, ['commit', '-q', '-m', 'init']);
		runGitAsSpec(root, ['update-ref', 'refs/remotes/origin/main', 'HEAD']);

		assert.deepEqual(checkChangelogReleaseSections(root), []);

		// git сам печатает `fatal: path 'CHANGELOG.md' does not exist in 'origin/main'` — для хоста
		// без CHANGELOG.md это штатный случай, поэтому CLI обязан не писать ничего.
		const cli = spawnSync(process.execPath, [path.resolve('tools/check-changelog-release.js')], {
			cwd: root,
			encoding: 'utf8',
		});

		assert.equal(cli.status, 0);
		assert.equal(cli.stderr, '');
	});

	test('collectReleaseHeadings видит заголовки версий', () => {
		assert.deepEqual(collectReleaseHeadings(PUBLISHED_CHANGELOG), ['1.2.3', '1.2.2']);
	});

	test('collectSectionVersions относится строки к секции', () => {
		const sections = collectSectionVersions(PUBLISHED_CHANGELOG);
		const lines = PUBLISHED_CHANGELOG.split('\n');
		const releasedIndex = lines.indexOf('- bullet released');
		const preambleIndex = lines.indexOf('# Changelog');

		assert.equal(sections[releasedIndex], '1.2.3');
		assert.equal(sections[preambleIndex], null);
	});

	test('parseDiffHunks считает добавления и удаления по хенкам', () => {
		const diff = [
			'diff --git a/CHANGELOG.md b/CHANGELOG.md',
			'index 1111111..2222222 100644',
			'--- a/CHANGELOG.md',
			'+++ b/CHANGELOG.md',
			'@@ -3,2 +3,3 @@',
			' context',
			'-removed',
			'+added one',
			'+added two',
			'\\ No newline at end of file',
		].join('\n');
		const [hunk] = parseDiffHunks(diff);

		assert.equal(hunk?.removedCount, 1);
		assert.deepEqual(hunk?.added, [
			{ lineIndex: 3, text: 'added one' },
			{ lineIndex: 4, text: 'added two' },
		]);
	});

	test('formatChangelogViolations указывает секцию и куда переносить', () => {
		const message = formatChangelogViolations([
			{ added: '- bullet late', kind: 'released-section', line: 7, packageVersion: '1.2.3', version: '1.2.3' },
		]);

		assert.match(message, /check-changelog-release/u);
		assert.match(message, /\[1\.2\.3\]/u);
		assert.match(message, /workflow\.md/u);
		assert.match(message, /Found 1 error\./u);
	});
});
