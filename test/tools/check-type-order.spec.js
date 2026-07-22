import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import {
	checkFileGlobalTypeDeclarationOrder,
	checkFileGlobalTypeMemberOrder,
	checkTypesIndexReferences,
	formatTypeOrderViolations,
	getDirectMemberNames,
	getExpectedAlphabeticalOrder,
} from '../../tools/lib/check-type-order.js';

describe('Инструменты/check-type-order', () => {
	test('checkTypesIndexReferences null для алфавитного порядка reference path', () => {
		const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-type-order-'));

		try {
			fs.mkdirSync(path.join(tempRoot, 'types'), { recursive: true });
			fs.writeFileSync(
				path.join(tempRoot, 'types', 'index.d.ts'),
				`/// <reference path="./a.d.ts" />
/// <reference path="./b.d.ts" />
`,
			);

			assert.equal(checkTypesIndexReferences(tempRoot), null);
		} finally {
			fs.rmSync(tempRoot, { force: true, recursive: true });
		}
	});

	test('checkFileGlobalTypeDeclarationOrder ловит нарушение порядка type', () => {
		const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-type-order-'));

		try {
			fs.mkdirSync(path.join(tempRoot, 'types'), { recursive: true });
			const filePath = path.join('types', 'demo.d.ts');
			fs.writeFileSync(
				path.join(tempRoot, filePath),
				`type Zebra = { id: string };
type Alpha = { id: string };
`,
			);

			assert.deepEqual(checkFileGlobalTypeDeclarationOrder(filePath, tempRoot), {
				expected: ['Alpha', 'Zebra'],
				file: filePath,
				names: ['Zebra', 'Alpha'],
			});
		} finally {
			fs.rmSync(tempRoot, { force: true, recursive: true });
		}
	});

	test('checkFileGlobalTypeMemberOrder ловит нарушение порядка полей', () => {
		const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-type-order-'));

		try {
			fs.mkdirSync(path.join(tempRoot, 'types'), { recursive: true });
			const filePath = path.join('types', 'demo.d.ts');
			fs.writeFileSync(
				path.join(tempRoot, filePath),
				`type Demo = {
	title: string;
	name: string;
};
`,
			);

			const violations = checkFileGlobalTypeMemberOrder(filePath, tempRoot);

			assert.equal(violations.length, 1);
			assert.equal(violations[0]?.typePath, 'Demo');
			assert.deepEqual(violations[0]?.expected, ['name', 'title']);
		} finally {
			fs.rmSync(tempRoot, { force: true, recursive: true });
		}
	});

	test('getDirectMemberNames не считает параметры function type', () => {
		const source = `type Demo = {
	closeApp: (server?: import('node:http').Server) => Promise<void>;
	createApp: (options?: CreateAppOptions) => import('node:http').Server;
};`;
		const openBraceIndex = source.indexOf('{');

		assert.deepEqual(getDirectMemberNames(source, openBraceIndex), ['closeApp', 'createApp']);
	});

	test('compareIdentifiers совпадает с Sort Lines для headTemplate и heading', () => {
		assert.deepEqual(getExpectedAlphabeticalOrder(['heading', 'headTemplate']), ['headTemplate', 'heading']);
	});

	test('formatTypeOrderViolations возвращает пустую строку без нарушений', () => {
		assert.equal(formatTypeOrderViolations([], [], null), '');
	});
});
