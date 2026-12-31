import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import {
	checkFileColocatedDtsConstOrder,
	checkFileModuleConstOrder,
	formatConstOrderViolations,
	isModuleConstBlock,
} from '../../tools/lib/check-const-order.js';

describe('Инструменты/check-const-order', () => {
	test('isModuleConstBlock true только для UPPER_SNAKE с двумя и более именами', () => {
		assert.equal(isModuleConstBlock(['ALPHA', 'BETA']), true);
		assert.equal(isModuleConstBlock(['ALPHA']), false);
		assert.equal(isModuleConstBlock(['alpha', 'beta']), false);
		assert.equal(isModuleConstBlock(['ALPHA', 'Beta']), false);
	});

	test('checkFileModuleConstOrder null для алфавитного UPPER_SNAKE-блока', () => {
		const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-const-order-'));

		try {
			const filePath = 'module.js';
			fs.writeFileSync(
				path.join(tempRoot, filePath),
				/* js */ `const ALPHA = 1;
const BETA = 2;

function run() {}
`,
			);

			assert.deepEqual(checkFileModuleConstOrder(filePath, tempRoot), []);
		} finally {
			fs.rmSync(tempRoot, { force: true, recursive: true });
		}
	});

	test('checkFileModuleConstOrder null для multiline UPPER_SNAKE const', () => {
		const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-const-order-'));

		try {
			const filePath = 'template.js';
			fs.writeFileSync(
				path.join(tempRoot, filePath),
				/* js */ `const ALPHA = /* html */ \`
\t<span>alpha</span>
\`;

const BETA = /* html */ \`
\t<span>beta</span>
\`;

function renderLayout() {}
`,
			);

			assert.deepEqual(checkFileModuleConstOrder(filePath, tempRoot), []);
		} finally {
			fs.rmSync(tempRoot, { force: true, recursive: true });
		}
	});

	test('Блок UPPER_SNAKE читается и после регулярного литерала с кавычкой', () => {
		const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-const-order-'));

		try {
			const filePath = 'regexp.js';
			fs.writeFileSync(
				path.join(tempRoot, filePath),
				/* js */ `const CLASS_REGEXP = /class="([^"]*)"/u;

const ZEBRA_REGEXP = /zebra/u;
const ALPHA_REGEXP = /alpha/u;

/** @param {string} value @returns {boolean} */
function readRow(value) {
	return ZEBRA_REGEXP.test(value) && ALPHA_REGEXP.test(value);
}
`,
			);

			// Кавычка внутри класса символов открывала фантомную строку до следующей кавычки,
			// и весь блок ниже выходил из поля зрения гейта даже при явной инверсии имён.
			assert.deepEqual(
				checkFileModuleConstOrder(filePath, tempRoot).map((violation) => violation.names),
				[['CLASS_REGEXP', 'ZEBRA_REGEXP', 'ALPHA_REGEXP']],
			);
		} finally {
			fs.rmSync(tempRoot, { force: true, recursive: true });
		}
	});

	test('Граница блока и начало функции читаются по одному погашенному тексту', () => {
		const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-const-order-'));

		try {
			// Скобка и кавычка внутри класса символов: сырой сканер глубины терял границу блока,
			// и вердикт зависел от того, какой из сканеров споткнулся первым, — а не от порядка кода.
			const source = /* js */ `const ATTR_REGEXP = /class="([^"]*)"/u;
const BOUNDARY_REGEXP = /[([,=:[!&|?{};+\\-*%<>~^]\\s*$/u;

/** @param {string} value @returns {string} */
function readClass(value) {
	return ATTR_REGEXP.exec(value)?.[1] ?? '';
}
`;
			fs.writeFileSync(path.join(tempRoot, 'clean.js'), source);
			fs.writeFileSync(path.join(tempRoot, 'leaky.js'), `${source}\nconst TAG = '<div class="plate"></div>';\n`);

			assert.deepEqual(checkFileModuleConstOrder('clean.js', tempRoot), []);
			assert.deepEqual(checkFileModuleConstOrder('leaky.js', tempRoot), [
				{
					expected: ['module UPPER_SNAKE const block before functions'],
					file: 'leaky.js',
					names: ['readClass'],
				},
			]);
		} finally {
			fs.rmSync(tempRoot, { force: true, recursive: true });
		}
	});

	test('checkFileModuleConstOrder ловит UPPER_SNAKE const после function', () => {
		const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-const-order-'));

		try {
			const filePath = 'layout.js';
			fs.writeFileSync(
				path.join(tempRoot, filePath),
				/* js */ `const ALPHA = 1;

function renderLayout() {}

const BETA = 2;
`,
			);

			assert.deepEqual(checkFileModuleConstOrder(filePath, tempRoot), [
				{
					expected: ['module UPPER_SNAKE const block before functions'],
					file: filePath,
					names: ['renderLayout'],
				},
			]);
		} finally {
			fs.rmSync(tempRoot, { force: true, recursive: true });
		}
	});

	test('checkFileModuleConstOrder ловит нарушение порядка UPPER_SNAKE-блока', () => {
		const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-const-order-'));

		try {
			const filePath = 'module.js';
			fs.writeFileSync(
				path.join(tempRoot, filePath),
				/* js */ `const BETA = 1;
const ALPHA = 2;

function run() {}
`,
			);

			assert.deepEqual(checkFileModuleConstOrder(filePath, tempRoot), [
				{
					expected: ['ALPHA', 'BETA'],
					file: filePath,
					names: ['BETA', 'ALPHA'],
				},
			]);
		} finally {
			fs.rmSync(tempRoot, { force: true, recursive: true });
		}
	});

	test('checkFileModuleConstOrder игнорирует camelCase const до function', () => {
		const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-const-order-'));

		try {
			const filePath = 'cli.js';
			fs.writeFileSync(
				path.join(tempRoot, filePath),
				/* js */ `const hostCwd = process.cwd();
const siteCoreRoot = path.join('..');

function run() {}
`,
			);

			assert.deepEqual(checkFileModuleConstOrder(filePath, tempRoot), []);
		} finally {
			fs.rmSync(tempRoot, { force: true, recursive: true });
		}
	});

	test('checkFileColocatedDtsConstOrder null для алфавитного declare const', () => {
		const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-const-order-'));

		try {
			const jsPath = 'foo.js';
			const dtsPath = 'foo.d.ts';
			fs.writeFileSync(path.join(tempRoot, jsPath), /* js */ `export {};\n`);
			fs.writeFileSync(
				path.join(tempRoot, dtsPath),
				`declare const ALPHA: number;
declare const BETA: number;
`,
			);

			assert.equal(checkFileColocatedDtsConstOrder(dtsPath, tempRoot), null);
		} finally {
			fs.rmSync(tempRoot, { force: true, recursive: true });
		}
	});

	test('formatConstOrderViolations включает позицию первого расхождения', () => {
		const output = formatConstOrderViolations(
			[{ expected: ['ALPHA', 'BETA'], file: 'module.js', names: ['BETA', 'ALPHA'] }],
			[],
		);

		assert.match(output, /position 1: BETA — expected ALPHA/);
		assert.match(output, /check-const-order/);
	});
});
