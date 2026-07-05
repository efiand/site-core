import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import {
	isNewerVersion,
	lockfileHasSemverRangeForPackage,
	resolveHostCwd,
	resolveTopLevelEmnapiVersion,
	restoreRolldownWasmLockfile,
} from '../../tools/restore-rolldown-wasm-lockfile.js';

const WASM_BINDING_KEY = 'node_modules/@rolldown/binding-wasm32-wasi';

/** @type {(actual: Record<string, unknown> | undefined, expected: Record<string, unknown>) => void} */
function assertLockEntryFieldsEqual(actual, expected) {
	assert.ok(actual, 'lock entry отсутствует');

	for (const key of Object.keys(expected).sort()) {
		const expectedValue = expected[key];

		if (key === 'dependencies' && expectedValue && typeof expectedValue === 'object') {
			assert.deepEqual(actual.dependencies, expectedValue);
			continue;
		}

		assert.equal(actual[key], expectedValue);
	}
}

/** @type {(actual: Record<string, unknown> | undefined, nested: Record<string, unknown>) => void} */
function assertTopLevelFromNested(actual, nested) {
	assertLockEntryFieldsEqual(
		actual,
		sortRecord({
			...(nested.dependencies ? { dependencies: nested.dependencies } : {}),
			dev: true,
			integrity: nested.integrity,
			license: 'MIT',
			optional: true,
			peer: true,
			resolved: nested.resolved,
			version: nested.version,
		}),
	);
}

/** @type {(entry: { dependencies?: Record<string, string>, integrity: string, resolved: string, version: string }) => Record<string, unknown>} */
function buildNestedLockEntryFixture({ dependencies, integrity, resolved, version }) {
	return sortRecord({
		...(dependencies ? { dependencies: sortStringRecord(dependencies) } : {}),
		integrity,
		license: 'MIT',
		optional: true,
		resolved,
		version,
	});
}

/** @type {(fields: Record<string, unknown>) => Record<string, unknown>} */
function sortRecord(fields) {
	return Object.fromEntries(
		Object.keys(fields)
			.sort()
			.map((key) => [key, fields[key]]),
	);
}

/** @type {(record: Record<string, string>) => Record<string, string>} */
function sortStringRecord(record) {
	return Object.fromEntries(
		Object.keys(record)
			.sort()
			.map((key) => [key, record[key]]),
	);
}

/** @type {(hostRoot: string, packages: Record<string, unknown>) => void} */
function writeLockfile(hostRoot, packages) {
	fs.writeFileSync(
		path.join(hostRoot, 'package-lock.json'),
		`${JSON.stringify({ lockfileVersion: 3, name: 'test-host', packages, version: '1.0.0' }, null, '\t')}\n`,
	);
}

describe('Инструменты/restore-rolldown-wasm-lockfile', () => {
	test('isNewerVersion сравнивает semver', () => {
		assert.equal(isNewerVersion('1.11.2', '1.11.1'), true);
		assert.equal(isNewerVersion('1.11.1', '1.11.2'), false);
		assert.equal(isNewerVersion('1.11.1', '1.11.1'), false);
	});

	test('lockfileHasSemverRangeForPackage находит ^ и ~ в dependencies', () => {
		assert.equal(
			lockfileHasSemverRangeForPackage(
				{
					packages: {
						'node_modules/foo': {
							dependencies: {
								'@emnapi/core': '^1.11.1',
							},
						},
					},
				},
				'@emnapi/core',
			),
			true,
		);
		assert.equal(
			lockfileHasSemverRangeForPackage(
				{
					packages: {
						[WASM_BINDING_KEY]: {
							dependencies: {
								'@emnapi/core': '1.11.1',
							},
						},
					},
				},
				'@emnapi/core',
			),
			false,
		);
	});

	test('resolveTopLevelEmnapiVersion без semver возвращает pin', () => {
		assert.equal(
			resolveTopLevelEmnapiVersion('@emnapi/core', '1.11.1', { packages: {} }, () => '9.9.9'),
			'1.11.1',
		);
	});

	test('resolveTopLevelEmnapiVersion при semver берёт newer из fetchLatest', () => {
		const lock = {
			packages: {
				'node_modules/@napi-rs/wasm-runtime': {
					dependencies: {
						'@emnapi/core': '^1.11.1',
					},
				},
			},
		};

		assert.equal(
			resolveTopLevelEmnapiVersion('@emnapi/core', '1.11.1', lock, () => '1.11.2'),
			'1.11.2',
		);
	});

	test('resolveTopLevelEmnapiVersion не опускается ниже pin', () => {
		const lock = {
			packages: {
				'node_modules/@napi-rs/wasm-runtime': {
					dependencies: {
						'@emnapi/core': '^1.11.1',
					},
				},
			},
		};

		assert.equal(
			resolveTopLevelEmnapiVersion('@emnapi/core', '1.11.1', lock, () => '1.11.0'),
			'1.11.1',
		);
	});

	test('restoreRolldownWasmLockfile дописывает top-level @emnapi/* из nested lock-записей', () => {
		const hostRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-wasm-lock-'));
		const coreDonor = buildNestedLockEntryFixture({
			dependencies: {
				'@emnapi/wasi-threads': '1.2.2',
				tslib: '^2.4.0',
			},
			integrity: 'sha512-core',
			resolved: 'https://registry.npmjs.org/@emnapi/core/-/core-1.11.0.tgz',
			version: '1.11.0',
		});
		const runtimeDonor = buildNestedLockEntryFixture({
			dependencies: {
				tslib: '^2.4.0',
			},
			integrity: 'sha512-runtime',
			resolved: 'https://registry.npmjs.org/@emnapi/runtime/-/runtime-1.11.0.tgz',
			version: '1.11.0',
		});

		writeLockfile(hostRoot, {
			'node_modules/site-core/node_modules/@emnapi/core': coreDonor,
			'node_modules/site-core/node_modules/@emnapi/runtime': runtimeDonor,
			[WASM_BINDING_KEY]: {
				dependencies: {
					'@emnapi/core': '1.11.0',
					'@emnapi/runtime': '1.11.0',
				},
			},
			[`${WASM_BINDING_KEY}/node_modules/@emnapi/core`]: coreDonor,
			[`${WASM_BINDING_KEY}/node_modules/@emnapi/runtime`]: runtimeDonor,
		});

		try {
			restoreRolldownWasmLockfile(hostRoot);

			const lock = JSON.parse(fs.readFileSync(path.join(hostRoot, 'package-lock.json'), 'utf8'));

			assertLockEntryFieldsEqual(lock.packages[`${WASM_BINDING_KEY}/node_modules/@emnapi/core`], coreDonor);
			assertLockEntryFieldsEqual(lock.packages[`${WASM_BINDING_KEY}/node_modules/@emnapi/runtime`], runtimeDonor);
			assertTopLevelFromNested(lock.packages['node_modules/@emnapi/core'], coreDonor);
			assertTopLevelFromNested(lock.packages['node_modules/@emnapi/runtime'], runtimeDonor);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('restoreRolldownWasmLockfile дописывает nested @emnapi/* под wasm-binding из donor lock-записей', () => {
		const hostRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-wasm-lock-'));
		const coreDonor = buildNestedLockEntryFixture({
			dependencies: {
				'@emnapi/wasi-threads': '1.2.2',
				tslib: '^2.4.0',
			},
			integrity: 'sha512-RSvbQmHzdKzNsLYa/wHrbc3KN4sYLKAdPZxqiM2HATqv/SBk2/ENSHpvXGaLOMcsAyz0poEGqkmmKYG3OWiJEQ==',
			resolved: 'https://registry.npmjs.org/@emnapi/core/-/core-1.11.1.tgz',
			version: '1.11.1',
		});
		const runtimeDonor = buildNestedLockEntryFixture({
			dependencies: {
				tslib: '^2.4.0',
			},
			integrity: 'sha512-vgj7R3y3Wgx24IQaGPA/R6YFXLHVMOZ0uVEyIQPaWs+rd1AzfEMXlAC22FYwO1XkKR6NPsq7mUandH8oIRdZFw==',
			resolved: 'https://registry.npmjs.org/@emnapi/runtime/-/runtime-1.11.1.tgz',
			version: '1.11.1',
		});

		writeLockfile(hostRoot, {
			'node_modules/site-core/node_modules/@emnapi/core': coreDonor,
			'node_modules/site-core/node_modules/@emnapi/runtime': runtimeDonor,
			[WASM_BINDING_KEY]: {
				dependencies: {
					'@emnapi/core': '1.11.1',
					'@emnapi/runtime': '1.11.1',
					'@napi-rs/wasm-runtime': '^1.1.6',
				},
			},
		});

		try {
			restoreRolldownWasmLockfile(hostRoot);

			const lock = JSON.parse(fs.readFileSync(path.join(hostRoot, 'package-lock.json'), 'utf8'));

			assertLockEntryFieldsEqual(lock.packages[`${WASM_BINDING_KEY}/node_modules/@emnapi/core`], coreDonor);
			assertLockEntryFieldsEqual(lock.packages[`${WASM_BINDING_KEY}/node_modules/@emnapi/runtime`], runtimeDonor);
			assertTopLevelFromNested(lock.packages['node_modules/@emnapi/core'], coreDonor);
			assertTopLevelFromNested(lock.packages['node_modules/@emnapi/runtime'], runtimeDonor);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('restoreRolldownWasmLockfile без package-lock.json не падает', () => {
		const hostRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-wasm-lock-'));

		try {
			restoreRolldownWasmLockfile(hostRoot);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('resolveHostCwd предпочитает INIT_CWD', () => {
		const previousInitCwd = process.env.INIT_CWD;

		process.env.INIT_CWD = path.join(os.tmpdir(), 'consumer-root');

		try {
			assert.equal(resolveHostCwd(), process.env.INIT_CWD);
		} finally {
			if (previousInitCwd === undefined) {
				delete process.env.INIT_CWD;
			} else {
				process.env.INIT_CWD = previousInitCwd;
			}
		}
	});
});
