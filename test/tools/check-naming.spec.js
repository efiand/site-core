import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import {
	checkFunctionNaming,
	checkRegexpNaming,
	checkTemplateSuffix,
	collectFunctionNames,
} from '../../tools/lib/check-naming.js';

/** @param {string} name @returns {string} */
function createFixture(name) {
	return fs.mkdtempSync(path.join(os.tmpdir(), `site-core-naming-${name}-`));
}

/** @param {string} root @param {string} file @param {string} source */
function writeSource(root, file, source) {
	const filePath = path.join(root, file);

	fs.mkdirSync(path.dirname(filePath), { recursive: true });
	fs.writeFileSync(filePath, source);
}

describe('Инструменты/check-naming', () => {
	test('verb-first ловит все формы объявления имени', () => {
		const root = createFixture('shapes');

		try {
			writeSource(
				root,
				'src/client/main.js',
				/* js */ `const publicTree = () => fs.readdirSync('.');

function makeRepo(root) {
	return root;
}

const service = { slugToFamilyName: (row) => row.name };

const holder = {
	asset(key) {
		return key;
	},
};

// выражения той же формы, что функция, — именами не называются
const range = (from && to ? from : to);
const paragraphs = (raw.match(/p/gu) ?? []).length;

if (ready) {
	run();
}

for (const item of list) {
	use(item);
}

/** @type {(callback: (error) => void, delay: number) => void} */
function debounce(callback, delay) {
	return callback(delay);
}
`,
			);

			const violations = checkFunctionNaming(root);

			assert.deepEqual(
				violations.map(({ line, name, rule }) => ({ line, name, rule })),
				[
					{ line: 1, name: 'publicTree', rule: 'verb-first' },
					{ line: 3, name: 'makeRepo', rule: 'verb-first' },
					{ line: 7, name: 'slugToFamilyName', rule: 'verb-first' },
					{ line: 10, name: 'asset', rule: 'verb-first' },
				],
			);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('предлог на конце имени — нарушение', () => {
		const root = createFixture('preposition');

		try {
			writeSource(
				root,
				'app/common/meta.js',
				/* js */ `export function metaOf(work) {
	return work.meta;
}
`,
			);

			const violations = checkFunctionNaming(root);

			assert.deepEqual(
				{ file: violations[0]?.file, line: violations[0]?.line, rule: violations[0]?.rule },
				{ file: 'app/common/meta.js', line: 1, rule: 'preposition-last' },
			);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('глаголы хоста дополняют список ядра', () => {
		const root = createFixture('verbs');

		try {
			writeSource(
				root,
				'test/data/work-info.spec.js',
				/* js */ `function keepLettersOnly(value) {
	return value;
}

function measureProseRhythm(lines) {
	return lines.length;
}
`,
			);

			assert.deepEqual(
				checkFunctionNaming(root).map(({ name }) => name),
				['keepLettersOnly', 'measureProseRhythm'],
			);
			assert.deepEqual(checkFunctionNaming(root, { verbs: ['keep', 'measure'] }), []);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('имена, которые издание не выбирает, вне проверки', () => {
		const root = createFixture('contract');

		try {
			writeSource(
				root,
				'app/server/routes/page.js',
				/* js */ `export default class Page {
	constructor(app) {
		this.app = app;
	}

	GET({ slug }) {
		return slug;
	}

	respondWith(value) {
		return value;
	}
}
`,
			);

			assert.deepEqual(
				checkFunctionNaming(root).map(({ name }) => name),
				['respondWith'],
			);
			assert.deepEqual(checkFunctionNaming(root, { allowedNames: ['respondWith'] }), []);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('префикс переопределяемой реализации проверяется по остатку имени', () => {
		const root = createFixture('default');

		try {
			writeSource(
				root,
				'server/lib/dispatcher.js',
				/* js */ `function defaultResolveRequest(url) {
	return url;
}

function defaultMetaOf(url) {
	return url;
}
`,
			);

			assert.deepEqual(
				checkFunctionNaming(root).map(({ name }) => name),
				['defaultMetaOf'],
			);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('ярлыки типов и служебные каталоги не читаются', () => {
		const root = createFixture('skipped');

		try {
			writeSource(
				root,
				'types/toolchain.d.ts',
				/* ts */ `export declare function rolldown(options): Bundle;
`,
			);
			writeSource(
				root,
				'src/client/widget.js',
				/* js */ `const asset = () => null;
`,
			);
			writeSource(
				root,
				'node_modules/site-core/index.js',
				/* js */ `const nested = () => null;
`,
			);
			writeSource(
				root,
				'tmp/scratch.js',
				/* js */ `const alpha = () => null;
`,
			);
			writeSource(
				root,
				'agents/site-core/client/lib/log.js',
				/* js */ `const omega = () => null;
`,
			);
			writeSource(
				root,
				'test/server/fixture.js',
				/* js */ `const zebra = () => null;
`,
			);

			// `test/` — код издания: имена в нём тоже держат конвенцию, в отличие от ярлыков
			// типов и служебных каталогов.
			assert.deepEqual(
				checkFunctionNaming(root).map(({ file, name }) => ({ file, name })),
				[
					{ file: 'src/client/widget.js', name: 'asset' },
					{ file: 'test/server/fixture.js', name: 'zebra' },
				],
			);
			assert.deepEqual(checkFunctionNaming(root, { skippedDirs: ['test'] }), [
				{
					detail: 'первое слово — не глагол из списка',
					file: 'src/client/widget.js',
					line: 1,
					name: 'asset',
					rule: 'verb-first',
				},
			]);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('collectFunctionNames даёт имя один раз на файл', () => {
		const names = collectFunctionNames(
			/* js */ `const readRow = (id) => id;

function readRow(id) {
	return id;
}

const writeRow = (id) => {
	return readRow(id);
};
`,
		);

		assert.deepEqual(
			names.map(({ line, name }) => ({ line, name })),
			[
				{ line: 1, name: 'readRow' },
				{ line: 7, name: 'writeRow' },
			],
		);
	});

	test('фрагмент разметки требует суффикса Template', () => {
		const root = createFixture('template');

		try {
			writeSource(
				root,
				'app/common/templates/work.js',
				/* js */ `const epigraphElement = /* html */ \`
	<blockquote>\${text}</blockquote>
\`;

const navShell = renderNav(items);

const captionBlock = {
	page: renderErrorPage(code),
};

const linksTemplate = /* html */ \`
	<ul>\${items}</ul>
\`;

const ORDER_TEMPLATE = /* html */ \`<li>\${item}</li>\`;

const logoAriaCurrent = route === current ? ' aria-current="page"' : '';

const caption = 'Главная';

const dumpRoute = {
	/** @type {RouteMethod} */
	async GET() {
		return { page: { pageTemplate: /* html */ \`<p>\${note}</p>\` } };
	},
};

const shareOpenerElement = renderFromTemplate(/* html */ \`
	<button>Поделиться</button>
\`);

const hintBlock =
	/* html */ \`<p>\${hint}</p>\`;
`,
			);

			assert.deepEqual(
				checkTemplateSuffix(root).map(({ line, name, rule }) => ({ line, name, rule })),
				[
					{ line: 1, name: 'epigraphElement', rule: 'template-suffix' },
					{ line: 5, name: 'navShell', rule: 'template-suffix' },
					{ line: 32, name: 'hintBlock', rule: 'template-suffix' },
				],
			);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('checkTemplateSuffix не читает пропущенный каталог', () => {
		const root = createFixture('template-skip');

		try {
			writeSource(
				root,
				'test/server/page.spec.js',
				/* js */ `const html = renderPage('/');
`,
			);

			assert.equal(checkTemplateSuffix(root).length, 1);
			assert.deepEqual(checkTemplateSuffix(root, { skippedDirs: ['test'] }), []);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('модульное регулярное выражение требует UPPER_SNAKE и суффикса', () => {
		const root = createFixture('regexp-module');

		try {
			writeSource(
				root,
				'app/server/lib/page.js',
				/* js */ `const DIVIDER_CLASSES = /_divider|_separated/u;

const CLASS_REGEXPS = /class="([^"]*)"/u;

const TIER =
	/_small/u;

const wrappedClasses = /content--poem/u;

const COPYRIGHT_REGEXP = /layout__copyright/u;

const SPLIT_REGEXPS = [/_a/u, /_b/u];

const HOME_REGEXP = new RegExp('^' + home, 'u');
`,
			);

			assert.deepEqual(
				checkRegexpNaming(root).map(({ line, name, rule }) => ({ line, name, rule })),
				[
					{ line: 1, name: 'DIVIDER_CLASSES', rule: 'suffix' },
					// Множественный суффикс у одиночного литерала ошибается составом значения.
					{ line: 3, name: 'CLASS_REGEXPS', rule: 'suffix' },
					// Форматтер переносит литерал на следующую строку — объявление читается всё равно.
					{ line: 5, name: 'TIER', rule: 'suffix' },
					{ line: 8, name: 'wrappedClasses', rule: 'scope' },
				],
			);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('массив регулярных литералов требует множественного числа', () => {
		const root = createFixture('regexp-array');

		try {
			writeSource(
				root,
				'tools/lib/check-css-structure.js',
				/* js */ `const SKIP_SELECTORS = ['.tox', '[hidden]'].map(escape);

const FUNCTION_SHAPES = [
	/^const/u,
	/^function/u,
];

const MIXED = ['строка', /_tail/u];

const RULES = ['media-last'];

const PLAIN_REGEXPS = [/^a/u];
`,
			);

			// Строковые наборы и смесь строки с литералом проверке не судья: массивом `RegExp`
			// они не являются, и суффикс им не обещан.
			assert.deepEqual(
				checkRegexpNaming(root).map(({ line, name, rule }) => ({ line, name, rule })),
				[{ line: 3, name: 'FUNCTION_SHAPES', rule: 'suffix' }],
			);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('суффикс называет тип значения, локальное выражение остаётся в camelCase', () => {
		const root = createFixture('regexp-scope');

		try {
			writeSource(
				root,
				'common/lib/parse-font-filename.js',
				/* js */ `const FAMILY_REGEXP = '([a-z-]+)-(400)';

function readRow(source) {
	const TIER = /_small/u;
	const queryRegexp = new RegExp(query, 'u');
	const open = /<(div|p)/u.exec(source);
	const half = width / 2;

	return TIER.test(source) || queryRegexp.test(open) || half;
}
`,
			);

			assert.deepEqual(
				checkRegexpNaming(root).map(({ line, name, rule }) => ({ line, name, rule })),
				[
					{ line: 1, name: 'FAMILY_REGEXP', rule: 'type' },
					// Результат `exec` и деление регулярным выражением не считаются, локальный
					// camelCase собран из аргументов и канону не противоречит.
					{ line: 4, name: 'TIER', rule: 'scope' },
				],
			);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('объявление внутри шаблонного литерала — не код модуля', () => {
		const root = createFixture('regexp-template');

		try {
			writeSource(
				root,
				'common/lib/service-worker-script.js',
				/* js */ `const CACHE_REGEXP = /cache/u;

const script = /* js */ \`const INNER_BLOCK = /cache/u;
const INNER_REGEXPS = [/[a-z]+/u];
\`;

const fontsRegistry = /* js */ \`export const fonts = [
	'verdana-400.woff2',
];
\`;
`,
			);

			// Исходник сервис-воркера и генератор реестра — тексты, которые код порождает:
			// их объявления гейт не видит, иначе ядро ругалось бы на собственный вывод.
			assert.deepEqual(checkRegexpNaming(root), []);
			assert.deepEqual(checkRegexpNaming(root, { skippedDirs: ['common'] }), []);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});
});
