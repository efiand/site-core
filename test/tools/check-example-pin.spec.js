/// <reference path="../../types/index.d.ts" />

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import {
	getExamplePinViolation,
	readExamplePinViolations,
	runExamplePinCheck,
} from '../../tools/lib/check-example-pin.js';

const EXAMPLE_REL_PATH = path.join('config', 'package.host.example.json');

/** @type {() => string} */
function createTempRoot() {
	return fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-example-pin-'));
}

/**
 * @param {string} root
 * @param {{ name?: string, pin?: string | null, version?: string }} [options]
 * @returns {void}
 */
function writeTree(root, { name = 'site-core', pin = 'github:efiand/site-core#1.2.3', version = '1.2.3' } = {}) {
	fs.mkdirSync(path.join(root, 'config'), { recursive: true });
	fs.writeFileSync(path.join(root, 'package.json'), `${JSON.stringify({ name, version }, null, '\t')}\n`);
	fs.writeFileSync(
		path.join(root, EXAMPLE_REL_PATH),
		`${JSON.stringify({ dependencies: pin === null ? {} : { 'site-core': pin } }, null, '\t')}\n`,
	);
}

describe('Инструменты/check-example-pin', () => {
	/** @type {string[]} */
	const tempRoots = [];

	after(() => {
		for (const tempRoot of tempRoots) {
			fs.rmSync(tempRoot, { force: true, recursive: true });
		}
	});

	/** @type {() => string} */
	function createRoot() {
		const root = createTempRoot();

		tempRoots.push(root);

		return root;
	}

	test('пина равного версии ядра гейт не находит', () => {
		const root = createRoot();

		writeTree(root);

		assert.deepEqual(readExamplePinViolations(root), []);
		assert.equal(runExamplePinCheck(root), 0);
	});

	test('пина ниже версии ядра гейт находит как pin-mismatch', () => {
		const root = createRoot();

		writeTree(root, { pin: 'github:efiand/site-core#1.2.2' });

		assert.deepEqual(readExamplePinViolations(root), [
			{
				current: '1.2.2',
				detail: 'пин держит отметку 1.2.2',
				expected: '1.2.3',
				rule: 'pin-mismatch',
				specifier: 'github:efiand/site-core#1.2.2',
			},
		]);
		assert.equal(runExamplePinCheck(root), 1);
	});

	test('пина выше версии ядра гейт находит симметрично', () => {
		const root = createRoot();

		writeTree(root, { pin: 'github:efiand/site-core#2.0.0', version: '1.9.9' });

		assert.equal(readExamplePinViolations(root)[0]?.rule, 'pin-mismatch');
	});

	test('pin формы git+https разбирается и не даёт ложной находки', () => {
		const root = createRoot();

		writeTree(root, { pin: 'git+https://github.com/efiand/site-core.git#1.2.3' });

		assert.deepEqual(readExamplePinViolations(root), []);
	});

	test('пустого поля site-core в примере гейт находит как pin-unparsed', () => {
		const root = createRoot();

		writeTree(root, { pin: null });

		assert.deepEqual(readExamplePinViolations(root), [
			{
				current: null,
				detail: 'поля `dependencies.site-core` в примере нет',
				expected: '1.2.3',
				rule: 'pin-unparsed',
				specifier: '',
			},
		]);
	});

	test('pin формы file: гейт находит как pin-unparsed', () => {
		const root = createRoot();

		writeTree(root, { pin: 'file:../site-core' });

		assert.deepEqual(readExamplePinViolations(root), [
			{
				current: null,
				detail: 'пин не разбирается как git-зависимость site-core',
				expected: '1.2.3',
				rule: 'pin-unparsed',
				specifier: 'file:../site-core',
			},
		]);
	});

	test('дерева без примера и дерева без package.json гейт не судит', () => {
		const emptyRoot = createRoot();
		const exampleOnlyRoot = createRoot();

		fs.mkdirSync(path.join(exampleOnlyRoot, 'config'), { recursive: true });
		fs.writeFileSync(path.join(exampleOnlyRoot, EXAMPLE_REL_PATH), '{\n\t"dependencies": {}\n}\n');

		assert.deepEqual(readExamplePinViolations(emptyRoot), []);
		assert.equal(runExamplePinCheck(emptyRoot), 0);
		assert.deepEqual(readExamplePinViolations(exampleOnlyRoot), []);
	});

	test('package.json без версии гейт не судит', () => {
		const root = createRoot();

		writeTree(root);
		fs.writeFileSync(path.join(root, 'package.json'), `${JSON.stringify({ name: 'site-core' }, null, '\t')}\n`);

		assert.deepEqual(readExamplePinViolations(root), []);
	});

	test('дерева издания с копией примера гейт не судит', () => {
		const root = createRoot();

		writeTree(root, { name: 'acme-host', pin: 'github:efiand/site-core#1.0.0', version: '2.0.0' });

		assert.deepEqual(readExamplePinViolations(root), []);
		assert.equal(runExamplePinCheck(root), 0);
	});

	test('getExamplePinViolation на нестроковый specifier даёт pin-unparsed', () => {
		assert.equal(getExamplePinViolation(undefined, '1.2.3')?.rule, 'pin-unparsed');
		assert.equal(getExamplePinViolation('github:efiand/site-core#1.2.3', '1.2.3'), null);
	});

	test('прогон ядра на себе даёт 0', () => {
		assert.equal(runExamplePinCheck(process.cwd()), 0);
	});
});
