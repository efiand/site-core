import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { main } from 'markdownlint-cli2';

const MARKDOWN_GLOB = '**/*.md';
const MARKDOWN_PRESET_REL = 'config/markdownlint.core.jsonc';

const siteCoreRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/**
 * Аргументы markdownlint-cli2: глоб плюс пресет core. Порядок как в `main`: сначала файл-глоб, потом
 * опции — флаг не прочитается как глоб, и наоборот. Пресет передаётся явным `--config`, поэтому хосту
 * не нужен ни symlink, ни своя копия: его собственный `.markdownlint-cli2.jsonc` инструмент найдёт сам
 * и перекроет правила по одному.
 * @type {(options?: { isWrite?: boolean }) => string[]}
 */
function buildMarkdownArgv({ isWrite = false } = {}) {
	const argv = [MARKDOWN_GLOB, '--config', path.join(siteCoreRoot, MARKDOWN_PRESET_REL)];

	if (isWrite) {
		argv.push('--fix');
	}

	return argv;
}

/**
 * Проверка markdown по общему пресету. Игнорирование берётся из `.gitignore` проверяемого дерева,
 * поэтому генерируемые каталоги (`dist/`, `node_modules/`, `tmp/`) перечислять не нужно.
 * Логгеры передаёт явно: без них `main` не печатает ничего — код возврата есть, строк нет.
 * @type {(cwd: string, options?: { isWrite?: boolean }) => Promise<number>}
 */
async function runMarkdownLint(cwd, options = {}) {
	return main({
		argv: buildMarkdownArgv(options),
		directory: cwd,
		logError: console.error,
		logMessage: console.info,
	});
}

export { buildMarkdownArgv, runMarkdownLint };
