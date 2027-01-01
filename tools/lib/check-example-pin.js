/// <reference path="../../types/index.d.ts" />

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import {
	SITE_CORE_PACKAGE_NAME,
	getSiteCoreDependency,
	parseSiteCoreGitPin,
} from '../../common/lib/parse-site-core-git-pin.js';
import { PACKAGE_FILE, readPackageJson } from './read-package-json.js';

// Пин эталона хоста равен версии ядра.
//
// [`config/package.host.example.json`](../../config/package.host.example.json) — шаблон, по которому
// издание заводит `dependencies.site-core`. Пин на несуществующий тег ломает установку, а пин на
// последнюю *вышедшую* отметку устаревает в момент следующего релиза: проверить её свежесть по дереву
// нельзя — это `git ls-remote --tags origin` (сеть), а `check-*` гоняются и в pre-commit, и локальные
// теги отстают от origin. Равенство с `"version"` ядра проверяется по файлам и двигается тем же
// релизным коммитом, что и bump версии (§ «Релиз site-core» [agents/workflow.md](../../agents/workflow.md)).
// До шага CI, создающего тег, пин указывает на ещё отсутствующий тег — окно равно длительности CI;
// у отстающего пина окна нет, но есть молчаливая установка на прошлую ревизию.
//
// Гейт судит только дерево пакета `site-core`: `site-core-lint` прогоняет этот же список в каталоге
// издания, и там равенство бессмысленно — пин эталона описывает ядро, а не версию издания. Скопировать
// `config/package.host.example.json` в дерево издания можно (миграция на него ссылается как на шаблон),
// поэтому пропуск привязан к имени пакета, а не к отсутствию файла.

const EXAMPLE_PACKAGE_FILE = 'config/package.host.example.json';

/** @type {(specifier: string | undefined, version: string) => ExamplePinViolation | null} */
function getExamplePinViolation(specifier, version) {
	if (typeof specifier !== 'string') {
		return {
			current: null,
			detail: 'поля `dependencies.site-core` в примере нет',
			expected: version,
			rule: 'pin-unparsed',
			specifier: '',
		};
	}

	const parsed = parseSiteCoreGitPin(specifier);

	if (!parsed) {
		return {
			current: null,
			detail: 'пин не разбирается как git-зависимость site-core',
			expected: version,
			rule: 'pin-unparsed',
			specifier,
		};
	}

	if (parsed.tag === version) {
		return null;
	}

	return {
		current: parsed.tag,
		detail: `пин держит отметку ${parsed.tag}`,
		expected: version,
		rule: 'pin-mismatch',
		specifier,
	};
}

/** @type {(root?: string) => ExamplePinViolation[]} */
function readExamplePinViolations(root = process.cwd()) {
	const examplePath = path.join(root, EXAMPLE_PACKAGE_FILE);
	const packagePath = path.join(root, PACKAGE_FILE);

	if (!existsSync(examplePath) || !existsSync(packagePath)) {
		return [];
	}

	const { name, version } = readPackageJson(root);

	// Чужое дерево — не нарушение: равенство касается только эталона ядра.
	if (name !== SITE_CORE_PACKAGE_NAME || typeof version !== 'string') {
		return [];
	}

	const exampleJson = JSON.parse(readFileSync(examplePath, 'utf8'));
	const violation = getExamplePinViolation(getSiteCoreDependency(exampleJson), version);

	return violation ? [violation] : [];
}

/** @type {(cwd?: string) => number} */
function runExamplePinCheck(cwd = process.cwd()) {
	const violations = readExamplePinViolations(cwd);

	if (!violations.length) {
		return 0;
	}

	const [{ detail, expected, specifier }] = violations;

	console.error(`${EXAMPLE_PACKAGE_FILE}: пин site-core обязан равняться "version" ядра (${expected}) — ${detail}.`);
	console.error(`  Сейчас: ${specifier === '' ? 'поля нет' : specifier}`);
	console.error('Исправление: переставить отметку в пине — шаг релиза идёт тем же коммитом, что и bump версии.');

	return 1;
}

export { getExamplePinViolation, readExamplePinViolations, runExamplePinCheck };
