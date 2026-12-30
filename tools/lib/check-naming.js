/// <reference path="../../types/index.d.ts" />

import fs from 'node:fs';
import path from 'node:path';

/**
 * Ярлыки типов: имена в них выбирает не репозиторий, а библиотека, которую ярлык
 * описывает (`declare function rolldown(…)`), и объявления там — не код.
 */
const AMBIENT_FILE_REGEXP = /\.d\.ts$/u;

/**
 * Блочные комментарии исходника: снимаются, но переводы строк в них остаются, чтобы
 * номера строк отчёта совпадали с исходником.
 */
const BLOCK_COMMENT_REGEXP = /\/\*[\s\S]*?\*\//gu;

const CAPITAL_FIRST_REGEXP = /^[A-Z]/u;

/**
 * Строка, закрывающая многострочный литерал: её отступ не читается — обратный штрих может
 * стоять глубже объявления, а тело шаблона отступам кода не подчиняется.
 */
const CLOSING_LINE_REGEXP = /^\s*[`)}\]]/u;

const CODE_EXTENSIONS_REGEXP = /\.(?:cjs|js|mjs|ts)$/u;

/** Конструкции той же формы, что метод объекта, — именами не называются. */
const CONTROL_KEYWORDS = new Set(['catch', 'do', 'else', 'for', 'if', 'return', 'switch', 'while', 'with']);

const DECLARATION_REGEXP = /^\s*(?:export\s+)?(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=/u;

/**
 * Имена, которые репозиторий не выбирает: методы роута заданы контрактом диспатчера
 * (`server/lib/route-dispatcher.js`), `constructor` и `default` — языком, `main` — CLI.
 */
const DEFAULT_ALLOWED_NAMES = [
	'DELETE',
	'GET',
	'HEAD',
	'OPTIONS',
	'PATCH',
	'POST',
	'PUT',
	'TRACE',
	'constructor',
	'default',
	'main',
];

/**
 * Глаголы, которыми ядро уже называет функции, плюс те, что названы в `agents/code-style.md`
 * (§Именование). Хост дополняет список своим (`verbs`), а не заменяет: закрытый список и есть
 * механизм проверки — новое слово появляется вместе с сознательной правкой именования.
 *
 * Проверка не включена в `lint-static-check`: список закрыт под то дерево, где он собран,
 * и чужие издания под него не правятся. Хост вызывает эти функции сам — из своего теста,
 * чтобы нарушение было видно и в CI, где линтер не запускается.
 */
const DEFAULT_FUNCTION_VERBS = [
	'add',
	'append',
	'apply',
	'assert',
	'authenticate',
	'bind',
	'build',
	'cancel',
	'capitalize',
	'check',
	'claim',
	'clean',
	'clear',
	'click',
	'close',
	'collect',
	'compare',
	'create',
	'decode',
	'debounce',
	'delete',
	'describe',
	'derive',
	'dispatch',
	'disable',
	'downgrade',
	'download',
	'dump',
	'enable',
	'ensure',
	'execute',
	'extract',
	'fetch',
	'find',
	'flush',
	'format',
	'generate',
	'get',
	'handle',
	'has',
	'hide',
	'highlight',
	'hyphenate',
	'init',
	'install',
	'is',
	'link',
	'lint',
	'load',
	'log',
	'mask',
	'match',
	'minify',
	'mock',
	'mount',
	'navigate',
	'normalize',
	'offset',
	'on',
	'open',
	'parse',
	'pick',
	'prepare',
	'print',
	'process',
	'prune',
	'quote',
	'read',
	'record',
	'register',
	'reinstall',
	'reload',
	'remove',
	'render',
	'reopen',
	'replace',
	'report',
	'require',
	'reset',
	'resize',
	'resolve',
	'respond',
	'restore',
	'run',
	'sanitize',
	'scan',
	'schedule',
	'send',
	'set',
	'settle',
	'setup',
	'should',
	'show',
	'shuffle',
	'skip',
	'spawn',
	'split',
	'stringify',
	'strip',
	'sync',
	'teardown',
	'toggle',
	'track',
	'transform',
	'truncate',
	'unbind',
	'update',
	'upgrade',
	'upload',
	'use',
	'validate',
	'verify',
	'wait',
	'walk',
	'wrap',
	'write',
];

/**
 * Реализации, переопределяемые хостом, ядро метит префиксом `default` — глагол стоит
 * сразу за ним (`defaultResolveRequest`), поэтому проверять надо остаток имени.
 */
const DEFAULT_PREFIX_REGEXP = /^default(?=[A-Z_$])/u;

/**
 * Функция ищется во всех своих формах, иначе проверка остаётся правилом про часть кода:
 * `=>` после параметров обязательно — иначе `const range = (from && to ? … : …)` и
 * `const paragraphs = (raw.match(…) ?? []).length` сошлись бы за функции. Метод отличается
 * от вызова фигурной скобкой сразу за параметрами. Форма свойства задевает и подписи
 * в JSDoc — `(callback: (…) => void) => void`: имена параметров там не имена функций,
 * поэтому комментарии снимаются до поиска (`maskComments`). Флаг `d` держит позицию имени:
 * ведущие `\s*` захватывают перевод строки, и по началу совпадения строка уезжала бы выше.
 */
const FUNCTION_SHAPE_REGEXPS = [
	/^\s*(?:export\s+)?(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>/dgmu,
	/^\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/dgmu,
	/\b([A-Za-z_$][\w$]*)\s*:\s*(?:async\s*)?(?:function\s+[\w$]*\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>/dgu,
	/^\s*(?:async\s+)?([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{/dgmu,
];

/**
 * Строка комментария целиком: в них тоже попадаются подписи вида `(callback: (…) => void)`,
 * и имя параметра в примере не имя функции. Обрезается только вся строка — правая часть
 * кода (`const x = 1; // renderFoo: () => …`) остаётся.
 */
const LINE_COMMENT_REGEXP = /^\s*\/\/.*$/gmu;

const LEADING_SPACE_REGEXP = /^\s*/u;

/**
 * Фрагмент разметки, ожидающий подстановки: маркер `/* html *\/` перед шаблоном, который
 * открывается тегом.
 */
const MARKUP_FRAGMENT_REGEXP = /\*\s+html\s+\*\/\s*`\s*</u;

/**
 * Предлог глаголом не становится: на первом месте его не пускает список глаголов
 * (`toPosixPath` вне него), на последнем запрещает это правило (`metaOf`).
 */
const PREPOSITION_LAST_REGEXP = /(?:Of|By|For|With|From)$/u;

/**
 * Ветка `=`/`?`/`:` прямо перед вызовом `render*` — значением объявления служит готовая
 * разметка. Ищется только в первой строке объявления: в теле роута (`page: renderErrorPage(…)`)
 * двоеточие стоит у свойства объекта, и объявление было бы помечено как шаблон.
 */
const RENDER_VALUE_REGEXP = /(?:=|\?|:)\s*(?:await\s+)?render[A-Z][\w$]*\s*\(/u;

const SKIP_DIRS = new Set(['agents', 'dist', 'node_modules', 'public', 'tmp', 'vendors']);

const TEMPLATE_SUFFIX_REGEXP = /(?:Template|_TEMPLATE)$/u;

/**
 * Имена функций вне конвенции «первое слово — глагол» (`agents/code-style.md`, §Именование).
 * Проверяются все формы объявления имени, на любой глубине файла.
 *
 * @param {string} [root=process.cwd()] @param {FunctionNamingOptions} [options]
 * @returns {FunctionNamingViolation[]}
 */
function checkFunctionNaming(root = process.cwd(), options = {}) {
	const resolvedRoot = path.resolve(root);
	const { allowedNames = [], skippedDirs = [], verbs = [] } = options;
	const knownVerbs = [...DEFAULT_FUNCTION_VERBS, ...verbs];
	const reserved = new Set([...DEFAULT_ALLOWED_NAMES, ...allowedNames]);
	/** @type {FunctionNamingViolation[]} */
	const violations = [];

	for (const filePath of collectSourceFiles(resolvedRoot, resolvedRoot, skippedDirs)) {
		for (const { line, name } of collectFunctionNames(fs.readFileSync(path.join(resolvedRoot, filePath), 'utf8'))) {
			if (reserved.has(name)) {
				continue;
			}

			// `default*` — метка переопределяемой реализации: после неё идёт тот же глагол,
			// но с заглавной, поэтому проверяется остаток имени с малой буквы.
			const subject = name
				.replace(DEFAULT_PREFIX_REGEXP, '')
				.replace(CAPITAL_FIRST_REGEXP, (first) => first.toLowerCase());

			if (PREPOSITION_LAST_REGEXP.test(subject)) {
				violations.push({
					detail: 'предлог на конце имени',
					file: filePath,
					line,
					name,
					rule: 'preposition-last',
				});
			} else if (!knownVerbs.some((verb) => subject === verb || subject.startsWith(verb))) {
				violations.push({
					detail: 'первое слово — не глагол из списка',
					file: filePath,
					line,
					name,
					rule: 'verb-first',
				});
			}
		}
	}

	// Имена собираются по формам объявления, а не по строчкам файла: отчёт упорядочивается
	// по файлу и строке, чтобы читаться как исходник.
	return violations.sort((first, second) => first.file.localeCompare(second.file) || first.line - second.line);
}

/**
 * Объявления, чьим значением служит разметка: фрагмент держится в имени с суффиксом
 * `Template`/`_TEMPLATE` (`agents/code-style.md`, §Именование). Имя без суффикса называет значение
 * его ролью (`epigraphElement`) или видом блока (`reviewBlock`), а вид блоку даёт CSS, не переменная.
 * Маркер отличает фрагмент от готовой страницы только по способу получения значения, поэтому на
 * имени поля возвращаемой модели (`template` в `{ statusCode, template }`) проверка даёт ложную
 * находку: такой странице суффикс не добавляют.
 *
 * @param {string} [root=process.cwd()] @param {{ skippedDirs?: readonly string[] }} [options]
 * @returns {FunctionNamingViolation[]}
 */
function checkTemplateSuffix(root = process.cwd(), options = {}) {
	const resolvedRoot = path.resolve(root);
	const { skippedDirs = [] } = options;
	/** @type {FunctionNamingViolation[]} */
	const violations = [];

	for (const filePath of collectSourceFiles(resolvedRoot, resolvedRoot, skippedDirs)) {
		const lines = fs.readFileSync(path.join(resolvedRoot, filePath), 'utf8').split('\n');

		for (const [index, line] of lines.entries()) {
			const name = DECLARATION_REGEXP.exec(line)?.[1];

			if (name === undefined || TEMPLATE_SUFFIX_REGEXP.test(name)) {
				continue;
			}

			if (RENDER_VALUE_REGEXP.test(line) || MARKUP_FRAGMENT_REGEXP.test(readDeclaration(lines, index))) {
				violations.push({
					detail: 'фрагмент разметки без суффикса `Template`',
					file: filePath,
					line: index + 1,
					name,
					rule: 'template-suffix',
				});
			}
		}
	}

	return violations;
}

/** Имена функций исходника с номерами строк: объявление, стрелочная константа, функция
 * в значении свойства (`resolvePages: async () => pickSamplePages()`) и метод объекта
 * (`async GET({ slug }) {`). Дубликаты имени даются один раз на файл.
 * @param {string} source @returns {{ line: number, name: string }[]} */
function collectFunctionNames(source) {
	const code = maskComments(source);
	/** @type {Map<string, number>} */
	const found = new Map();

	for (const shape of FUNCTION_SHAPE_REGEXPS) {
		for (const match of code.matchAll(shape)) {
			// Группа с именем — первая и единственная: её позиция берётся из `indices`, а не
			// из третьего элемента массива, где лежит номер совпадения.
			const [, name] = match;

			if (!CONTROL_KEYWORDS.has(name) && !found.has(name)) {
				found.set(name, code.slice(0, getMatchNameStart(match, name)).split('\n').length);
			}
		}
	}

	return [...found].map(([name, line]) => ({ line, name }));
}

/** Пути файлов кода относительно `root` (через `/`), по алфавиту. Скрытые каталоги и
 * `SKIP_DIRS` не читаются: `agents/` на хосте — symlink на ядро и чужие издания.
 * @param {string} dir @param {string} root @param {readonly string[]} skippedDirs @returns {string[]} */
function collectSourceFiles(dir, root, skippedDirs = []) {
	/** @type {string[]} */
	const files = [];

	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		if (entry.name.startsWith('.') || SKIP_DIRS.has(entry.name) || skippedDirs.includes(entry.name)) {
			continue;
		}

		const filePath = path.join(dir, entry.name);

		if (entry.isDirectory()) {
			files.push(...collectSourceFiles(filePath, root, skippedDirs));
		} else if (entry.isFile() && CODE_EXTENSIONS_REGEXP.test(entry.name) && !AMBIENT_FILE_REGEXP.test(entry.name)) {
			files.push(path.relative(root, filePath).split(path.sep).join('/'));
		}
	}

	return files.sort();
}

/** Отступ строки: `exec` на пустой строке возвращает `null`, у неё и отступа нет.
 * @param {string} line @returns {number} */
function getIndent(line) {
	return LEADING_SPACE_REGEXP.exec(line)?.[0].length ?? 0;
}

/** Номер строки имени функции: считается по группе с именем, а не по началу совпадения —
 * формы захватывают ведущие переводы строк.
 * @param {RegExpMatchArray} match @param {string} name @returns {number} */
function getMatchNameStart(match, name) {
	return match.indices?.[1]?.[0] ?? (match.index ?? 0) + match[0].indexOf(name);
}

/** Комментарии исходника вытесняются пробелами, переводы строк в них остаются: номера
 * строк отчёта должны совпадать с исходником, а не со срезанным текстом.
 * @param {string} source @returns {string} */
function maskComments(source) {
	return source
		.replace(BLOCK_COMMENT_REGEXP, (comment) => comment.replace(/[^\n]/gu, ' '))
		.replace(LINE_COMMENT_REGEXP, (comment) => comment.replace(/[^\n]/gu, ' '));
}

/** Текст объявления от строки с `=` до конца выражения: закрывающей литерал строки,
 * нового объявления или строки не глубже самого объявления. Полное выражение разбирать
 * не нужно — форматтер нормализует отступы, поэтому они читаются как граница.
 * @param {string[]} lines @param {number} start @returns {string} */
function readDeclaration(lines, start) {
	const baseIndent = getIndent(lines[start]);
	const picked = [lines[start]];

	for (let index = start + 1; index < lines.length; index += 1) {
		const line = lines[index];

		if (
			CLOSING_LINE_REGEXP.test(line) ||
			DECLARATION_REGEXP.test(line) ||
			(line.trim() !== '' && getIndent(line) <= baseIndent)
		) {
			break;
		}

		picked.push(line);
	}

	return picked.join('\n');
}

export {
	DEFAULT_ALLOWED_NAMES,
	DEFAULT_FUNCTION_VERBS,
	checkFunctionNaming,
	checkTemplateSuffix,
	collectFunctionNames,
	collectSourceFiles,
	maskComments,
};
