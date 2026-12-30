import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const CHANGELOG_FILE = 'CHANGELOG.md';
const PACKAGE_FILE = 'package.json';
const RELEASE_HEADING_REGEXP = /^## \[(\d+\.\d+\.\d+)\]/u;
const UNIFIED_HUNK_REGEXP = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/u;

/** @param {string} [root=process.cwd()] @returns {Array<{ added: string, kind: string, line: number, packageVersion: string, version: string }>} */
function checkChangelogReleaseSections(root = process.cwd()) {
	const resolvedRoot = path.resolve(root);
	const publishedSource = runGit(resolvedRoot, ['show', `origin/main:${CHANGELOG_FILE}`]);

	if (!fs.existsSync(path.join(resolvedRoot, CHANGELOG_FILE)) || publishedSource === null) {
		return [];
	}

	// `--unified=0`: каждый хенк — только сам изменённый участок, иначе контекст склеивает
	// вставку новой секции с правкой соседней вышедшей строки в один хенк.
	const diff = runGit(resolvedRoot, ['diff', '--unified=0', 'origin/main', '--', CHANGELOG_FILE]);

	if (diff === null || !diff.trim()) {
		return [];
	}

	const published = new Set(collectReleaseHeadings(publishedSource));
	const sections = collectSectionVersions(fs.readFileSync(path.join(resolvedRoot, CHANGELOG_FILE), 'utf8'));
	const packageVersion = readPackageVersion(resolvedRoot);
	/** @type {Array<{ added: string, kind: string, line: number, packageVersion: string, version: string }>} */
	const violations = [];

	for (const { added, removedCount } of parseDiffHunks(diff)) {
		// Хенк, где удалено не меньше строк, чем добавлено, — правка существующего текста
		// (опечатка, битая ссылка, уточнение), а не новая запись в секцию.
		const isEdit = added.length <= removedCount;

		for (const { lineIndex, text } of added) {
			const heading = text.match(RELEASE_HEADING_REGEXP);

			if (heading) {
				if (!published.has(heading[1]) && heading[1] !== packageVersion) {
					violations.push({
						added: heading[0],
						kind: 'unbumped-heading',
						line: lineIndex + 1,
						packageVersion: packageVersion ?? 'unknown',
						version: heading[1],
					});
				}

				continue;
			}

			const section = sections[lineIndex];

			if (section && !isEdit && published.has(section)) {
				violations.push({
					added: text,
					kind: 'released-section',
					line: lineIndex + 1,
					packageVersion: packageVersion ?? 'unknown',
					version: section,
				});
			}
		}
	}

	return violations;
}

/** @param {string} source @returns {string[]} */
function collectReleaseHeadings(source) {
	/** @type {string[]} */
	const headings = [];

	for (const line of source.split(/\r?\n/u)) {
		const match = line.match(RELEASE_HEADING_REGEXP);

		if (match) {
			headings.push(match[1]);
		}
	}

	return headings;
}

/** @param {string} source @returns {Array<string | null>} версия секции, к которой относится каждая строка */
function collectSectionVersions(source) {
	/** @type {Array<string | null>} */
	const sections = [];
	/** @type {string | null} */
	let current = null;

	for (const line of source.split(/\r?\n/u)) {
		const [, headingVersion] = line.match(RELEASE_HEADING_REGEXP) ?? [];

		if (headingVersion) {
			current = headingVersion;
		}

		sections.push(current);
	}

	return sections;
}

/** @param {Array<{ added: string, kind: string, line: number, packageVersion: string, version: string }>} violations @returns {string} */
function formatChangelogViolations(violations) {
	const lines = [
		`❌ error: check-changelog-release — CHANGELOG adds lines to released sections (${violations.length} line(s))`,
	];
	/** @type {Set<string>} */
	const reported = new Set();

	for (const { added, kind, line, packageVersion, version } of violations) {
		const key = `${kind}\u0000${version}`;

		if (reported.has(key)) {
			continue;
		}

		reported.add(key);

		if (kind === 'unbumped-heading') {
			lines.push(
				'',
				`  ❌ ${CHANGELOG_FILE}:${line} — new section [${version}] while "${PACKAGE_FILE}" version is ${packageVersion}`,
				'    fix: bump "version" in package.json and package-lock.json first (release steps 1–2),',
				'    or ask which release the change belongs to (agents/workflow.md, "CHANGELOG.md")',
			);
			continue;
		}

		lines.push(
			'',
			`  ❌ ${CHANGELOG_FILE}:${line} — section [${version}] is already on origin/main, so the release is out`,
			`    added: ${added.trim().slice(0, 90)}`,
			'    fix: move the entry into the pending release section (editing lines of a released',
			'    section is allowed; adding them is not), or ask which release the change belongs to',
			'    (agents/workflow.md, "CHANGELOG.md")',
		);
	}

	lines.push('', `Found ${violations.length} error${violations.length === 1 ? '' : 's'}.`);

	return lines.join('\n');
}

/** @param {string} diff @returns {Array<{ added: Array<{ lineIndex: number, text: string }>, removedCount: number }>} */
function parseDiffHunks(diff) {
	/** @type {Array<{ added: Array<{ lineIndex: number, text: string }>, removedCount: number }>} */
	const hunks = [];
	/** @type {{ added: Array<{ lineIndex: number, text: string }>, removedCount: number } | null} */
	let current = null;
	let newLine = 0;

	for (const line of diff.split(/\r?\n/u)) {
		const header = line.match(UNIFIED_HUNK_REGEXP);

		if (header) {
			current = { added: [], removedCount: 0 };
			hunks.push(current);
			newLine = Number(header[1]);
			continue;
		}

		if (
			!current ||
			line.startsWith('diff ') ||
			line.startsWith('index ') ||
			line.startsWith('--- ') ||
			line.startsWith('+++ ') ||
			line.startsWith('\\')
		) {
			continue;
		}

		if (line.startsWith('+')) {
			current.added.push({ lineIndex: newLine - 1, text: line.slice(1) });
			newLine += 1;
			continue;
		}

		if (line.startsWith('-')) {
			current.removedCount += 1;
			continue;
		}

		newLine += 1;
	}

	return hunks;
}

/** @param {string} [root=process.cwd()] @returns {string | null} */
function readPackageVersion(root = process.cwd()) {
	const packagePath = path.join(path.resolve(root), PACKAGE_FILE);

	if (!fs.existsSync(packagePath)) {
		return null;
	}

	const { version } = /** @type {{ version?: string }} */ (JSON.parse(fs.readFileSync(packagePath, 'utf8')));

	return version ?? null;
}

/** @param {string} [cwd=process.cwd()] */
function runChangelogReleaseCheck(cwd = process.cwd()) {
	const violations = checkChangelogReleaseSections(cwd);

	if (violations.length) {
		console.error(formatChangelogViolations(violations));
		process.exit(1);
	}
}

/** @param {string} root @param {string[]} gitArgs @returns {string | null} */
function runGit(root, gitArgs) {
	try {
		// stderr глушится: в репозитории без CHANGELOG.md git пишет `fatal: path … does not exist`,
		// а для хоста это штатный случай — проверка на нём молчит вместе с гейтом.
		return execFileSync('git', gitArgs, {
			cwd: root,
			encoding: 'utf8',
			maxBuffer: 8 * 1024 * 1024,
			stdio: ['ignore', 'pipe', 'ignore'],
		});
	} catch {
		return null;
	}
}

export {
	checkChangelogReleaseSections,
	collectReleaseHeadings,
	collectSectionVersions,
	formatChangelogViolations,
	parseDiffHunks,
	readPackageVersion,
	runChangelogReleaseCheck,
};
