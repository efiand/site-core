/// <reference path="../../types/index.d.ts" />

import fs from 'node:fs';
import path from 'node:path';
import { maskLiterals } from './source-literals.js';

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
 * чтобы нарушение было видно и в CI, где линтер не запускается. Суффиксная проверка
 * (`checkRegexpNaming`) стоит в общем списке гейтов: суффикс называет тип значения, а он
 * в любом издяти тот же.
 */
const DEFAULT_FUNCTION_VERBS = [
	'add',
	'advance',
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
	'reschedule',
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

/** Суффикс `Element` называет тип значения — узел DOM. Такое значение приходит из функции, а
 * не литералом, и `Template` от него не ждут; сниманием всей проверки под таким именем тут же
 * скрывалась бы разметка, объявленная литералом, — поэтому претензия остаётся только к нему.
 */
const ELEMENT_NAME_REGEXP = /Element$/u;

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

const LEADING_SPACE_REGEXP = /^\s*/u;

/**
 * Строка комментария целиком: в них тоже попадаются подписи вида `(callback: (…) => void)`,
 * и имя параметра в примере не имя функции. Обрезается только вся строка — правая часть
 * кода (`const x = 1; // renderFoo: () => …`) остаётся.
 */
const LINE_COMMENT_REGEXP = /^\s*\/\/.*$/gmu;

/**
 * Маркер `/* html *\/`, открывающий строку: форматтер унёс значение объявления на строку
 * после `=`.
 */
const MARKUP_HEAD_REGEXP = /^\s*\/\*\s+html\s+\*\/\s*`/u;

/**
 * Фрагмент разметки, ожидающий подстановки: маркер `/* html *\/` стоит сразу после `=`, то есть
 * открывает значение объявления, а не аргумент вызова и не значение поля модели.
 */
const MARKUP_VALUE_REGEXP = /=\s*\/\*\s+html\s+\*\/\s*`/u;

/**
 * Предлог глаголом не становится: на первом месте его не пускает список глаголов
 * (`toPosixPath` вне него), на последнем запрещает это правило (`metaOf`).
 */
const PREPOSITION_LAST_REGEXP = /(?:Of|By|For|With|From)$/u;

/**
 * Элемент массива регулярных выражений: литерал, `new RegExp` или ссылка на модульную
 * `_REGEXP`. Флаг `y` ведёт разбор по позициям: запятая внутри `{3,5}` — часть литерала,
 * и `split(',')` разорвал бы её на два элемента.
 */
const REGEXP_ARRAY_ELEMENT_REGEXP =
	/\s*(\/(?:\\.|\[[^\]]*\]|[^/\\\n])*\/[dgimsuvy]*|new\s+RegExp\s*\([^)]*\)|[A-Z][A-Z0-9_]*_REGEXPS?\b)\s*,?\s*/uy;

/** Остаток массива после последнего элемента: закрывающая скобка, запятая и пробелы. */
const REGEXP_ARRAY_TAIL_REGEXP = /^[\],\s]*$/u;

/** Значение начинается сборкой выражения из частей: `new RegExp(шаблон, флаги)`. */
const REGEXP_CONSTRUCTOR_REGEXP = /^\s*new\s+RegExp\s*\(/u;

/**
 * Значение начинается регулярным литералом. После флагов обязана стоять граница выражения:
 * без неё `/^\/([^/]+)\/([^/]+)$/.exec(адрес)` оборвался бы на слэше внутри класса `[^/]`
 * и был бы принят за выражение, хотя значение объявления — результат `exec`.
 */
const REGEXP_HEAD_REGEXP = /^\s*\/(?:\\.|\[[^\]]*\]|[^/\\\n])*\/[dgimsuvy]*(?=$|[,;)\s])/u;

/** Суффикс, которым канон называет тип значения (§Именование). */
const REGEXP_SUFFIX_REGEXP = /_REGEXPS?$/u;

/**
 * Ветка `=`/`?`/`:` прямо перед вызовом `render*` — значением объявления служит готовая
 * разметка. Ищется только в первой строке объявления: в теле роута (`page: renderErrorPage(…)`)
 * двоеточие стоит у свойства объекта, и объявление было бы помечено как шаблон.
 */
const RENDER_VALUE_REGEXP = /(?:=|\?|:)\s*(?:await\s+)?render[A-Z][\w$]*\s*\(/u;

const SKIP_DIRS = new Set(['agents', 'dist', 'node_modules', 'public', 'tmp', 'vendors']);

/** Значение — строка, а не выражение: суффикс `_REGEXP` под таким именем ошибается типом. */
const STRING_HEAD_REGEXP = /^\s*['"`]/u;

const TEMPLATE_SUFFIX_REGEXP = /(?:Template|_TEMPLATE)$/u;

/** Имя модульной константы (§Константы модуля): регулярное выражение на этом уровне — UPPER_SNAKE. */
const UPPER_SNAKE_NAME_REGEXP = /^[A-Z][A-Z0-9_]*$/u;

/** Значение объявления перенесено за `=`: строка кончается знаком присваивания. */
const VALUE_WRAP_REGEXP = /=\s*$/u;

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
 * Именование регулярных выражений (`agents/code-style.md`, §Именование и §Константы модуля):
 * модульный литерал — UPPER_SNAKE с суффиксом `_REGEXP`, массив литералов — `_REGEXPS`,
 * суффикс называет тип значения, а не строку с шаблоном, и вне модуля выражение остаётся
 * в camelCase-имени.
 *
 * В отличие от глагольной проверки, правило включено в `lint-static-check`: оно описывает
 * тип значения, а не словарь издания, — править под него чужое дерево не нужно.
 *
 * @param {string} [root=process.cwd()] @param {{ skippedDirs?: readonly string[] }} [options]
 * @returns {FunctionNamingViolation[]}
 */
function checkRegexpNaming(root = process.cwd(), options = {}) {
	const resolvedRoot = path.resolve(root);
	const { skippedDirs = [] } = options;
	/** @type {FunctionNamingViolation[]} */
	const violations = [];

	for (const filePath of collectSourceFiles(resolvedRoot, resolvedRoot, skippedDirs)) {
		const lines = maskLiterals(fs.readFileSync(path.join(resolvedRoot, filePath), 'utf8')).split('\n');

		for (const { kind, line, name, top } of collectRegexpDeclarations(lines)) {
			// Массив требует множественного числа: по суффиксу читают состав значения.
			const expected = kind === 'array' ? '_REGEXPS' : '_REGEXP';
			const upper = UPPER_SNAKE_NAME_REGEXP.test(name);
			/** @type {string} */
			let detail = '';
			/** @type {string} */
			let rule = '';

			if (kind === 'string') {
				rule = 'type';
				detail = 'суффикс `_REGEXP` называет тип значения, а значение — строка';
			} else if (!top && upper) {
				rule = 'scope';
				detail =
					'регулярное выражение в локальной UPPER_SNAKE-константе: независимое от аргументов уходит в модуль, а собранное из аргументов называется camelCase';
			} else if (top && !upper && kind !== 'constructor') {
				rule = 'scope';
				detail = 'модульное регулярное выражение названо camelCase';
			} else if (top && upper && !name.endsWith(expected)) {
				rule = 'suffix';
				detail = REGEXP_SUFFIX_REGEXP.test(name)
					? `суффикс не соответствует значению: ожидается \`${expected}\``
					: `нет суффикса \`${expected}\``;
			}

			if (rule) {
				violations.push({ detail, file: filePath, line, name, rule });
			}
		}
	}

	return violations.sort((first, second) => first.file.localeCompare(second.file) || first.line - second.line);
}

/**
 * Объявления, чьим значением служит разметка: фрагмент держится в имени с суффиксом
 * `Template`/`_TEMPLATE` (`agents/code-style.md`, §Именование). Имя без суффикса называет значение
 * его ролью (`epigraphElement`) или видом блока (`reviewBlock`), а вид блоку даёт CSS, не переменная.
 * Маркер читается там, где он открывает значение: после ключа поля (`pageTemplate: /* html *\/ …`)
 * он судит роль значения, а не имя переменной, и на объявлении объекта роута (`dumpRoute = { … }`)
 * дал бы ложную находку — так же, как вызов `render*` ищется только в первой строке объявления.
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

			// Значение `render*` под именем на `Element` — узел DOM: суффикс называет тип, и
			// разметкой такое объявление не притворяется.
			const isElementName = ELEMENT_NAME_REGEXP.test(name);

			if (isMarkupDeclaration(lines, index) || (!isElementName && RENDER_VALUE_REGEXP.test(line))) {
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

/**
 * Объявления, которых касается канон `_REGEXP`: имя, форма значения и уровень. Значение
 * читается вместе с продолжением — форматтер переносит литерал на следующую строку, если он
 * не влезает после `=`. Строковые значения возвращаются только под именем с суффиксом:
 * суффикс обещает `RegExp`, и строка под ним — находка, остальным строкам проверка не судья.
 * @param {string[]} lines строки исходника, из которых сняты комментарии и чужие литералы
 * @returns {{ kind: string, line: number, name: string, top: boolean }[]} */
function collectRegexpDeclarations(lines) {
	/** @type {{ kind: string, line: number, name: string, top: boolean }[]} */
	const found = [];

	for (const [index, line] of lines.entries()) {
		const match = DECLARATION_REGEXP.exec(line);

		if (!match) {
			continue;
		}

		const value = readDeclaration(lines, index).slice(match[0].length);
		const elements = countRegexpElements(value);
		/** @type {string} */
		let kind = '';

		if (elements > 0) {
			kind = 'array';
		} else if (REGEXP_CONSTRUCTOR_REGEXP.test(value)) {
			kind = 'constructor';
		} else if (REGEXP_HEAD_REGEXP.test(value)) {
			kind = 'literal';
		} else if (REGEXP_SUFFIX_REGEXP.test(match[1]) && STRING_HEAD_REGEXP.test(value)) {
			kind = 'string';
		}

		if (kind) {
			found.push({ kind, line: index + 1, name: match[1], top: getIndent(line) === 0 });
		}
	}

	return found;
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

/**
 * Массив регулярных выражений: значение открывается `[`, и до его закрытия идут только
 * токены `RegExp` через запятую. Возвращает их число — `-1`, если это не массив выражений
 * (смешанный набор проверяющему не судья).
 * @param {string} value @returns {number} */
function countRegexpElements(value) {
	const text = value.trim();

	if (!text.startsWith('[')) {
		return -1;
	}

	let count = 0;
	let cursor = 1;

	while (cursor < text.length) {
		REGEXP_ARRAY_ELEMENT_REGEXP.lastIndex = cursor;

		if (!REGEXP_ARRAY_ELEMENT_REGEXP.test(text)) {
			break;
		}

		count += 1;
		cursor = REGEXP_ARRAY_ELEMENT_REGEXP.lastIndex;
	}

	return REGEXP_ARRAY_TAIL_REGEXP.test(text.slice(cursor)) ? count : -1;
}

/** @param {FunctionNamingViolation[]} violations @returns {string} */
function formatRegexpNamingViolations(violations) {
	if (violations.length === 0) {
		return '';
	}

	const lines = violations.map(({ detail, file, line, rule }) => `  ${file}:${line} — ${rule}: ${detail}`);

	return ['❌ error: check-regexp-naming — регулярные выражения вне канона `_REGEXP`', '', ...lines, ''].join('\n');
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

/**
 * Разметка служит значением объявления: маркер стоит сразу после `=` или начинает следующую
 * строку, когда форматтер унёс значение туда. Маркер в аргументе вызова уходит в функцию, а
 * после ключа поля называет роль значения модели — ни то, ни другое именем переменной не зовётся.
 * @param {string[]} lines @param {number} start @returns {boolean} */
function isMarkupDeclaration(lines, start) {
	if (MARKUP_VALUE_REGEXP.test(lines[start])) {
		return true;
	}

	if (!VALUE_WRAP_REGEXP.test(lines[start])) {
		return false;
	}

	const continuation = lines.slice(start + 1).find((line) => line.trim() !== '');

	return continuation !== undefined && MARKUP_HEAD_REGEXP.test(continuation);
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

/**
 * Гейт канона `_REGEXP`: печатает находки и возвращает код возврата.
 * @param {string} [root=process.cwd()] @param {{ skippedDirs?: readonly string[] }} [options]
 * @returns {number} */
function runRegexpNamingCheck(root = process.cwd(), options = {}) {
	const message = formatRegexpNamingViolations(checkRegexpNaming(root, options));

	if (message) {
		console.error(message);
		return 1;
	}

	return 0;
}

export {
	DEFAULT_ALLOWED_NAMES,
	DEFAULT_FUNCTION_VERBS,
	checkFunctionNaming,
	checkRegexpNaming,
	checkTemplateSuffix,
	collectFunctionNames,
	collectRegexpDeclarations,
	collectSourceFiles,
	countRegexpElements,
	formatRegexpNamingViolations,
	maskComments,
	runRegexpNamingCheck,
};
