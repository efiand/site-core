import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import {
	checkColocatedDtsOrder,
	checkFileColocatedDtsOrder,
	checkFileFunctionBlankLines,
	checkFileFunctionOrder,
	checkFileJsdocFormatting,
	checkFunctionOrder,
	findFirstOrderMismatch,
	formatViolations,
	getTopLevelFunctionNames,
	getTopLevelFunctions,
} from '../../tools/lib/check-function-order.js';

describe('Инструменты/check-function-order', () => {
	/** @type {string} */
	let tempRoot;

	before(() => {
		tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-function-order-'));
	});

	after(() => {
		fs.rmSync(tempRoot, { force: true, recursive: true });
	});

	it('getTopLevelFunctionNames игнорирует вложенные function', () => {
		const names = getTopLevelFunctionNames(`
function zebra() {
	function nested() {}
	return function inner() {};
}

async function alpha() {}
`);

		assert.deepEqual(names, ['zebra', 'alpha']);
	});

	it('getTopLevelFunctionNames видит функцию, в теле которой литерал держит скобку', () => {
		// Сырой сканер тела не знает регулярных литералов: `{` внутри `/[{]/u` считался
		// открывающей скобкой, глубина не возвращалась к нулю, `findFunctionBodyEnd` отдавал -1 —
		// и объявление молча исчезало из списка вместе с проверкой порядка.
		const names = getTopLevelFunctionNames(/* js */ `function readBrace(source) {
	return /[{]/u.test(source);
}

function readQuote(source) {
	return /['"]/gu.test(source);
}
`);

		assert.deepEqual(names, ['readBrace', 'readQuote']);
	});

	it('checkFileFunctionOrder ловит перестановку за литералом с обратным штрихом', () => {
		// Другой режим той же слепоты: `\`` внутри регулярного литерала открывает шаблон,
		// и весь файл ниже становится невидим для сканера.
		const filePath = 'blind-order.js';
		fs.writeFileSync(
			path.join(tempRoot, filePath),
			/* js */ `const TICK_REGEXP = /\`/u;

function readSource(source) {
	return source.replace(TICK_REGEXP, '');
}

function getDeclaration(source) {
	return source.replace(/['"]/gu, '');
}

export { getDeclaration, readSource };
`,
		);

		assert.deepEqual(checkFileFunctionOrder(filePath, tempRoot), {
			expected: ['getDeclaration', 'readSource'],
			file: filePath,
			names: ['readSource', 'getDeclaration'],
		});
	});

	it('checkFileFunctionOrder null для одной функции', () => {
		const filePath = 'single.js';
		fs.writeFileSync(path.join(tempRoot, filePath), 'function only() {}\n');

		assert.strictEqual(checkFileFunctionOrder(filePath, tempRoot), null);
	});

	it('checkFileFunctionOrder null для алфавитного порядка', () => {
		const filePath = 'sorted.js';
		fs.writeFileSync(
			path.join(tempRoot, filePath),
			`function alpha() {}\n\nfunction beta() {}\n\nexport { alpha, beta };\n`,
		);

		assert.strictEqual(checkFileFunctionOrder(filePath, tempRoot), null);
	});

	it('checkFileFunctionOrder null для route-хелперов после const', () => {
		const filePath = 'app/server/routes/article-id.js';
		fs.mkdirSync(path.join(tempRoot, 'app', 'server', 'routes'), { recursive: true });
		fs.writeFileSync(
			path.join(tempRoot, filePath),
			`const articlesQuery = getArticlesQuery();\n\nconst articleIdRoute = {};\n\nfunction getArticlesQuery() {}\n\nfunction getRelatedArticlesQuery() {}\n\nexport { articleIdRoute };\n`,
		);

		assert.strictEqual(checkFileFunctionOrder(filePath, tempRoot), null);
	});

	it('checkFileFunctionOrder ловит route-хелперы до const', () => {
		const filePath = 'app/server/routes/wrong-order.js';
		fs.mkdirSync(path.join(tempRoot, 'app', 'server', 'routes'), { recursive: true });
		fs.writeFileSync(
			path.join(tempRoot, filePath),
			`function getArticlesQuery() {}\n\nconst articleIdRoute = {};\n\nexport { articleIdRoute };\n`,
		);

		assert.notStrictEqual(checkFileFunctionOrder(filePath, tempRoot), null);
	});

	it('checkFileFunctionOrder ловит нарушение порядка', () => {
		const filePath = 'wrong.js';
		fs.writeFileSync(
			path.join(tempRoot, filePath),
			`function zebra() {}\n\nfunction alpha() {}\n\nexport { alpha, zebra };\n`,
		);

		assert.deepEqual(checkFileFunctionOrder(filePath, tempRoot), {
			expected: ['alpha', 'zebra'],
			file: filePath,
			names: ['zebra', 'alpha'],
		});
	});

	it('checkFileColocatedDtsOrder null для алфавитного declare и export', () => {
		const jsPath = 'module.js';
		const dtsPath = 'module.d.ts';
		fs.writeFileSync(
			path.join(tempRoot, jsPath),
			`function alpha() {}\n\nfunction beta() {}\n\nexport { alpha, beta };\n`,
		);
		fs.writeFileSync(
			path.join(tempRoot, dtsPath),
			`declare function alpha(): void;\n\ndeclare function beta(): void;\n\nexport { alpha, beta };\n`,
		);

		assert.strictEqual(checkFileColocatedDtsOrder(dtsPath, tempRoot), null);
	});

	it('checkFileColocatedDtsOrder ловит порядок declare, отличный от export', () => {
		const jsPath = 'guard.js';
		const dtsPath = 'guard.d.ts';
		fs.writeFileSync(
			path.join(tempRoot, jsPath),
			`function beta() {}\n\nfunction alpha() {}\n\nexport { alpha, beta };\n`,
		);
		fs.writeFileSync(
			path.join(tempRoot, dtsPath),
			`declare function beta(): void;\n\ndeclare function alpha(): void;\n\nexport { alpha, beta };\n`,
		);

		assert.deepEqual(checkFileColocatedDtsOrder(dtsPath, tempRoot), {
			expected: ['alpha', 'beta'],
			file: dtsPath,
			names: ['beta', 'alpha'],
		});
	});

	it('checkColocatedDtsOrder сканирует colocated .d.ts рядом с .js', () => {
		const scanRoot = path.join(tempRoot, 'dts-scan');
		fs.mkdirSync(scanRoot, { recursive: true });
		fs.writeFileSync(
			path.join(scanRoot, 'ok.js'),
			'function alpha() {}\n\nfunction beta() {}\n\nexport { alpha, beta };\n',
		);
		fs.writeFileSync(
			path.join(scanRoot, 'ok.d.ts'),
			'declare function alpha(): void;\n\ndeclare function beta(): void;\n\nexport { alpha, beta };\n',
		);
		fs.writeFileSync(
			path.join(scanRoot, 'bad.js'),
			'function alpha() {}\n\nfunction beta() {}\n\nexport { alpha, beta };\n',
		);
		fs.writeFileSync(
			path.join(scanRoot, 'bad.d.ts'),
			'declare function beta(): void;\n\ndeclare function alpha(): void;\n\nexport { alpha, beta };\n',
		);

		assert.deepEqual(checkColocatedDtsOrder(scanRoot), [
			{ expected: ['alpha', 'beta'], file: 'bad.d.ts', names: ['beta', 'alpha'] },
		]);
	});

	it('checkFunctionOrder пропускает tmp и node_modules', () => {
		const scanRoot = path.join(tempRoot, 'scan');
		fs.mkdirSync(path.join(scanRoot, 'tmp'), { recursive: true });
		fs.mkdirSync(path.join(scanRoot, 'node_modules', 'pkg'), { recursive: true });
		fs.writeFileSync(path.join(scanRoot, 'ok.js'), 'function alpha() {}\n\nfunction beta() {}\n');
		fs.writeFileSync(path.join(scanRoot, 'tmp', 'bad.js'), 'function zebra() {}\n\nfunction alpha() {}\n');
		fs.writeFileSync(
			path.join(scanRoot, 'node_modules', 'pkg', 'bad.js'),
			'function zebra() {}\n\nfunction alpha() {}\n',
		);

		assert.deepEqual(checkFunctionOrder(scanRoot), []);
	});

	it('checkFileFunctionBlankLines null при пустой строке между функциями', () => {
		const filePath = 'spaced.js';
		fs.writeFileSync(path.join(tempRoot, filePath), `function alpha() {}\n\nfunction beta() {}\n`);

		assert.deepEqual(checkFileFunctionBlankLines(filePath, tempRoot), []);
	});

	it('checkFileFunctionBlankLines ловит отсутствие пустой строки', () => {
		const filePath = 'tight.js';
		fs.writeFileSync(path.join(tempRoot, filePath), `function alpha() {}\nfunction beta() {}\n`);

		assert.deepEqual(checkFileFunctionBlankLines(filePath, tempRoot), [
			{ after: 'beta', before: 'alpha', file: filePath },
		]);
	});

	it('findFunctionBlockStart берёт только JSDoc непосредственно перед function', () => {
		const source = `/** @type {Record<string, string>} */
const ITEMS = {};

/**
 * @param {string} name
 */
function first() {}

/** @type {() => void} */
function second() {}
`;
		const functions = getTopLevelFunctions(source);

		assert.strictEqual(functions[0].name, 'first');
		assert.ok(source.slice(functions[0].blockStart, functions[0].blockStart + 3) === '/**');
		assert.notStrictEqual(functions[0].blockStart, source.indexOf('/** @type {Record'));
		assert.strictEqual(functions[1].name, 'second');
		assert.ok(source.slice(functions[1].blockStart).startsWith('/** @type'));
	});

	it('getTopLevelFunctions находит function с многострочными параметрами', () => {
		const source = `function initService({
\tapiKey,
\thost,
}) {
\treturn { apiKey, host };
}

function trackEvent() {}
`;
		const functions = getTopLevelFunctions(source);

		assert.deepEqual(
			functions.map(({ name }) => name),
			['initService', 'trackEvent'],
		);
		assert.ok(functions[0].bodyEnd > functions[0].blockStart);
		assert.ok(functions[0].bodyEnd < functions[1].blockStart);
	});

	it('getTopLevelFunctions находит function с деструктуризацией и = {}', () => {
		const source = fs.readFileSync(path.join(process.cwd(), 'client/lib/init-yandex-metrika.js'), 'utf8');
		const functions = getTopLevelFunctions(source);

		assert.deepEqual(
			functions.map(({ name }) => name),
			[
				'cancelMetrikaInitTimeout',
				'downgradeMetrikaToBasic',
				'ensureYmStub',
				'flushMetrikaHitsQueue',
				'initYandexMetrika',
				'reloadMetrika',
				'resolveMetrikaInitOptions',
				'runMetrikaInit',
				'setMetrikaRuntimeMode',
				'trackPageView',
				'upgradeMetrikaToFull',
			],
		);
		assert.deepEqual(checkFileFunctionBlankLines('client/lib/init-yandex-metrika.js', process.cwd()), []);
	});

	it('getTopLevelFunctions находит function после непарной кавычки в строке', () => {
		// Непарная `"` внутри `/class="([^"]*)"/u` и апостроф в комментарии не имеют права
		// переводить сканер в режим строки до конца файла: литералы `'` и `"` там не живут.
		const source = `const CLASS_REGEXP = /class="([^"]*)"/u;

// don't treat the next lines as text
function zebra() {}

function alpha() {}
`;

		assert.deepEqual(
			getTopLevelFunctions(source).map(({ name }) => name),
			['zebra', 'alpha'],
		);
	});

	it('getTopLevelFunctions не разрывает шаблонный литерал переводом строки', () => {
		const source = ['const markup = `<b>вот', 'function nested() {}', '`;', '', 'function alpha() {}'].join('\n');

		assert.deepEqual(getTopLevelFunctionNames(source), ['alpha']);
	});

	it('formatViolations помечает нарушения как error', () => {
		const output = formatViolations(
			[{ expected: ['alpha', 'zebra'], file: 'tools/wrong.js', names: ['zebra', 'alpha'] }],
			[],
			[],
		);

		assert.match(output, /^❌ error: check-function-order/u);
		assert.match(output, /❌ tools\/wrong\.js/u);
		assert.match(output, /position 1: zebra — expected alpha/u);
		assert.match(output, /Found 1 error\./u);
	});

	it('formatViolations выводит нарушения colocated .d.ts', () => {
		const output = formatViolations(
			[],
			[],
			[],
			[{ expected: ['alpha', 'beta'], file: 'common/lib/guard.d.ts', names: ['beta', 'alpha'] }],
		);

		assert.match(output, /declare function order in colocated \.d\.ts/u);
		assert.match(output, /❌ common\/lib\/guard\.d\.ts/u);
		assert.match(output, /Found 1 error\./u);
	});

	it('findFirstOrderMismatch возвращает первое расхождение', () => {
		assert.deepEqual(findFirstOrderMismatch(['zebra', 'alpha'], ['alpha', 'zebra']), {
			actual: 'zebra',
			expected: 'alpha',
			index: 1,
		});
		assert.strictEqual(findFirstOrderMismatch(['alpha', 'beta'], ['alpha', 'beta']), null);
	});

	it('checkFileJsdocFormatting ловит разорванный /** @type и пустую строку перед */', () => {
		const splitType = 'broken-split.js';
		fs.writeFileSync(path.join(tempRoot, splitType), `/** @type {() => void}\n */\nfunction alpha() {}\n`);

		assert.deepEqual(checkFileJsdocFormatting(splitType, tempRoot), [
			{
				file: splitType,
				line: 1,
				message: 'JSDoc @type must close on the same line ( */ ), not on the next line',
			},
		]);

		const blankBeforeClose = 'broken-blank.js';
		fs.writeFileSync(path.join(tempRoot, blankBeforeClose), `/**\n * @type {() => void}\n\n */\nfunction beta() {}\n`);

		assert.deepEqual(checkFileJsdocFormatting(blankBeforeClose, tempRoot), [
			{
				file: blankBeforeClose,
				line: 3,
				message: 'Remove the blank line before */ inside JSDoc',
			},
		]);
	});
});
