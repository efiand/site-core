import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CSS_PATH = path.join('src', 'client', 'css', 'common', 'global.css');
const JS_PATH = path.join('src', 'client', 'js', 'app.js');
/** Версия site-core, на которую перепинено рабочее дерево, когда пин задан. */
const NEXT_PIN = '1.17.0';
const PIN_PATH = 'package.json';
const REGISTRY_PATH = path.join('app', 'common', 'configure-site.js');

/**
 * Правки файлов издания на диске: существующий файл дописывается, нового в HEAD нет — он остаётся
 * неотслеженным, и `git diff` его не видит.
 * @param {string} root @param {string[]} files @param {string} note @returns {void} */
function applyRepoEdits(root, files, note) {
	for (const file of files) {
		const target = path.join(root, file);

		if (fs.existsSync(target)) {
			fs.appendFileSync(target, note);
			continue;
		}

		fs.mkdirSync(path.dirname(target), { recursive: true });
		fs.writeFileSync(target, note);
	}
}

/**
 * Временное издание: HEAD с реестром `version` и правки рабочего дерева без коммита — ровно то
 * состояние, в котором хост встречает проверку счётчиков. `committed` без значения оставляет HEAD
 * без реестра; `pin` задаёт версию site-core в HEAD, а рабочее дерево перепинено на следующую;
 * `staged` берёт правки в индекс — как это делает хост перед коммитом.
 * @param {{ committed?: Record<string, number> | null, pin?: string | null, staged?: boolean, touched?: string[], working: Record<string, number> }} options
 * @returns {{ root: string }} */
function createHostRegistryRepo({ committed = null, pin = null, staged = false, touched = [], working }) {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-host-registry-'));

	writeRepoFile(root, CSS_PATH, 'body {\n\tcolor: #000;\n}\n');
	writeRepoFile(root, JS_PATH, 'console.info(1);\n');

	if (committed) {
		writeRepoFile(root, REGISTRY_PATH, createRegistrySource(committed));
	}

	if (pin) {
		writeRepoFile(root, PIN_PATH, createPinSource(pin));
	}

	runGitInRepo(root, ['init', '-q', '-b', 'main']);
	runGitInRepo(root, ['add', '--', '.']);
	runGitInRepo(root, ['commit', '-q', '-m', 'Издание']);

	writeRepoFile(root, REGISTRY_PATH, createRegistrySource(working));
	applyRepoEdits(root, touched, '/* правка рабочего дерева */\n');

	if (pin) {
		writeRepoFile(root, PIN_PATH, createPinSource(NEXT_PIN));
	}

	if (staged) {
		runGitInRepo(root, ['add', '--', '.']);
	}

	return { root };
}

/** Объявление пина site-core.
 * @param {string} version @returns {string} */
function createPinSource(version) {
	return `{\n\t"dependencies": {\n\t\t"site-core": "github:efiand/site-core#${version}"\n\t}\n}\n`;
}

/** Тело реестра `version` с нужными счётчиками.
 * @param {Record<string, number>} values @returns {string} */
function createRegistrySource(values) {
	const entries = Object.entries(values)
		.map(([name, value]) => `\t\t\t${name}: ${value},`)
		.join('\n');

	return `export function configureSite(config) {
\tsiteConfig = {
\t\t...config,
\t\tversion: {
${entries}
\t\t},
\t};
}
`;
}

/** @param {string} root @param {string[]} gitArgs @returns {void} */
function runGitInRepo(root, gitArgs) {
	execFileSync('git', ['-c', 'user.name=spec', '-c', 'user.email=spec@example.com', ...gitArgs], {
		cwd: root,
		stdio: 'ignore',
	});
}

/** Файл издания с нужным содержимым.
 * @param {string} root @param {string} file @param {string} contents @returns {void} */
function writeRepoFile(root, file, contents) {
	const target = path.join(root, file);

	fs.mkdirSync(path.dirname(target), { recursive: true });
	fs.writeFileSync(target, contents);
}

export { createHostRegistryRepo };
