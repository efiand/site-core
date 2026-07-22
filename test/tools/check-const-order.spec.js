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
