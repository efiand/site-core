/// <reference path="../../types/index.d.ts" />

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import {
	getRolldownWasmLockfileIssues,
	runRolldownWasmLockfileCheck,
} from '../../tools/lib/check-rolldown-wasm-lockfile.js';

const WASM_BINDING_KEY = 'node_modules/@rolldown/binding-wasm32-wasi';

/** @type {(wasmBindingDependencies: Record<string, string>, resolvedEntries: Record<string, WasmLockEntry>) => { packages: Record<string, WasmLockEntry> }} */
function buildLock(wasmBindingDependencies, resolvedEntries) {
	return {
		packages: {
			...resolvedEntries,
			[WASM_BINDING_KEY]: { dependencies: wasmBindingDependencies, version: '1.2.3' },
		},
	};
}

/** @type {(hostRoot: string, packages: Record<string, WasmLockEntry>) => void} */
function writeLockfile(hostRoot, packages) {
	fs.writeFileSync(
		path.join(hostRoot, 'package-lock.json'),
		`${JSON.stringify({ lockfileVersion: 3, name: 'test-host', packages, version: '1.0.0' }, null, '\t')}\n`,
	);
}

describe('Инструменты/check-rolldown-wasm-lockfile', () => {
	/** @type {string[]} */
	const tempRoots = [];

	after(() => {
		for (const tempRoot of tempRoots) {
			fs.rmSync(tempRoot, { force: true, recursive: true });
		}
	});

	/** @type {() => string} */
	function createHostRoot() {
		const hostRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-wasm-check-'));

		tempRoots.push(hostRoot);

		return hostRoot;
	}

	test('getRolldownWasmLockfileIssues без wasm-обёртки в lockfile не находит проблем', () => {
		assert.deepEqual(
			getRolldownWasmLockfileIssues({ packages: { 'node_modules/rolldown': { version: '1.2.3' } } }),
			[],
		);
		assert.deepEqual(getRolldownWasmLockfileIssues({}), []);
	});

	test('getRolldownWasmLockfileIssues на обёртку без @emnapi (rolldown ≥ 1.5) не находит проблем', () => {
		assert.deepEqual(
			getRolldownWasmLockfileIssues(
				buildLock({ '@oxc-project/types': '0.163.0' }, { 'node_modules/@oxc-project/types': { version: '0.163.0' } }),
			),
			[],
		);
	});

	test('getRolldownWasmLockfileIssues на отсутствующую запись @oxc-project/types находит нарушение', () => {
		assert.deepEqual(getRolldownWasmLockfileIssues(buildLock({ '@oxc-project/types': '0.163.0' }, {})), [
			'@oxc-project/types@0.163.0',
		]);
	});

	test('getRolldownWasmLockfileIssues на заявленные зависимости без записей перечисляет нарушения', () => {
		assert.deepEqual(
			getRolldownWasmLockfileIssues(
				buildLock({ '@emnapi/core': '1.11.1', '@emnapi/runtime': '1.11.1', '@napi-rs/wasm-runtime': '^1.1.6' }, {}),
			),
			['@emnapi/core@1.11.1', '@emnapi/runtime@1.11.1', '@napi-rs/wasm-runtime@^1.1.6'],
		);
	});

	test('getRolldownWasmLockfileIssues проверяет не только @emnapi/*', () => {
		assert.deepEqual(
			getRolldownWasmLockfileIssues(
				buildLock(
					{ '@napi-rs/wasm-runtime': '~1.2.2', '@tybys/wasm-util': '0.10.1' },
					{ 'node_modules/@tybys/wasm-util': { version: '0.10.0' } },
				),
			),
			['@napi-rs/wasm-runtime@~1.2.2', '@tybys/wasm-util@0.10.1'],
		);
	});

	test('getRolldownWasmLockfileIssues на mismatch версии pin считает нарушением', () => {
		assert.deepEqual(
			getRolldownWasmLockfileIssues(
				buildLock(
					{ '@emnapi/core': '1.11.1' },
					{
						'node_modules/@emnapi/core': { version: '1.11.0' },
						[`${WASM_BINDING_KEY}/node_modules/@emnapi/core`]: { version: '1.11.1' },
					},
				),
			),
			[],
		);

		assert.deepEqual(
			getRolldownWasmLockfileIssues(
				buildLock({ '@emnapi/core': '1.11.1' }, { 'node_modules/@emnapi/core': { version: '1.11.0' } }),
			),
			['@emnapi/core@1.11.1'],
		);
	});

	test('getRolldownWasmLockfileIssues на semver-диапазон требует только наличия записи', () => {
		assert.deepEqual(
			getRolldownWasmLockfileIssues(
				buildLock({ '@emnapi/runtime': '^1.11.1' }, { 'node_modules/@emnapi/runtime': { version: '1.11.3' } }),
			),
			[],
		);
	});

	test('runRolldownWasmLockfileCheck без package-lock.json возвращает 0', () => {
		assert.equal(runRolldownWasmLockfileCheck(createHostRoot()), 0);
	});

	test('runRolldownWasmLockfileCheck на целом lockfile возвращает 0', () => {
		const hostRoot = createHostRoot();

		writeLockfile(
			hostRoot,
			buildLock(
				{ '@emnapi/core': '1.11.1', '@napi-rs/wasm-runtime': '~1.2.2' },
				{
					'node_modules/@emnapi/core': { version: '1.11.1' },
					'node_modules/@napi-rs/wasm-runtime': { version: '1.2.4' },
				},
			).packages,
		);

		assert.equal(runRolldownWasmLockfileCheck(hostRoot), 0);
	});

	test('runRolldownWasmLockfileCheck на частично вырезанном поддереве возвращает 1 и именует пакет', () => {
		const hostRoot = createHostRoot();

		writeLockfile(hostRoot, buildLock({ '@emnapi/core': '1.11.1' }, {}).packages);

		/** @type {string[]} */
		const messages = [];
		const originalConsoleError = console.error;

		console.error = (message) => messages.push(String(message));

		try {
			assert.equal(runRolldownWasmLockfileCheck(hostRoot), 1);
		} finally {
			console.error = originalConsoleError;
		}

		assert.ok(messages.join('\n').includes('@emnapi/core@1.11.1'));
	});
});
