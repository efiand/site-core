/// <reference path="../../types/index.d.ts" />

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

// Самопроверка lockfile вместо восстановления wasm-поддерева rolldown.
//
// npm на не-wasm ОС вырезает из lockfile optional wasm-поддерево rolldown. Опасен
// только **частичный** вырез: запись `@rolldown/binding-wasm32-wasi` осталась, а
// заявленные в её `dependencies` подпакеты (`@emnapi/*`, `@napi-rs/wasm-runtime`,
// `@tybys/wasm-util` — набор зависит от версии rolldown) — нет. Тогда `npm ci` падает
// ещё до postinstall (`EUSAGE … Missing: @emnapi/core@… from lock file`), а отсутствие
// всей обёртки — нормально (на не-wasm ОС она не ставится). На `rolldown` ≥ 1.5 обёртка
// зависит лишь от `@oxc-project/types`, поэтому проверка — страховка против связок
// npm/rolldown, где поддерево всё ещё вырезается.
//
// Правку не вносит: lockfile чинится установкой (`npm install`) и коммитится уже
// исправленным — молча дописывать записи означало бы расходиться с деревом node_modules.

const EXACT_VERSION_REGEXP = /^\d/u;
const TOP_LEVEL_PREFIX = 'node_modules/';
const WASM_BINDING_KEY = 'node_modules/@rolldown/binding-wasm32-wasi';

/** @type {(lock: { packages?: Record<string, WasmLockEntry> }) => string[]} */
function getRolldownWasmLockfileIssues(lock) {
	const packages = lock.packages ?? {};
	const wasmBinding = packages[WASM_BINDING_KEY];

	// Обёрты нет целиком — npm ci её не ждёт.
	if (!wasmBinding) {
		return [];
	}

	return getWasmBindingDeps(wasmBinding)
		.filter(([packageName, pinnedVersion]) => !isWasmDepResolved(packages, packageName, pinnedVersion))
		.map(([packageName, pinnedVersion]) => `${packageName}@${pinnedVersion}`);
}

/** @type {(wasmBinding: WasmLockEntry) => [string, string][]} */
function getWasmBindingDeps(wasmBinding) {
	return Object.entries(wasmBinding.dependencies ?? {}).filter(([, version]) => typeof version === 'string');
}

/** @type {(packages: Record<string, WasmLockEntry>, packageName: string, pinnedVersion: string) => boolean} */
function isWasmDepResolved(packages, packageName, pinnedVersion) {
	const entry =
		packages[`${WASM_BINDING_KEY}/${TOP_LEVEL_PREFIX}${packageName}`] ?? packages[`${TOP_LEVEL_PREFIX}${packageName}`];

	if (!entry) {
		return false;
	}

	// Semver-диапазон разрешает npm — presence достаточно, точность проверит `npm ci`.
	if (!EXACT_VERSION_REGEXP.test(pinnedVersion)) {
		return true;
	}

	return entry.version === pinnedVersion;
}

/** @type {(cwd?: string) => number} */
function runRolldownWasmLockfileCheck(cwd = process.cwd()) {
	const packageLockPath = path.join(cwd, 'package-lock.json');

	if (!existsSync(packageLockPath)) {
		return 0;
	}

	const issues = getRolldownWasmLockfileIssues(JSON.parse(readFileSync(packageLockPath, 'utf8')));

	if (!issues.length) {
		return 0;
	}

	console.error(
		'package-lock.json: у @rolldown/binding-wasm32-wasi остались `dependencies` без записей в lockfile — `npm ci` упадёт «Missing: … from lock file»:',
	);

	for (const issue of issues) {
		console.error(`  - ${issue}`);
	}

	console.error('Исправление: `npm install` (lockfile допишется) и закоммитить package-lock.json.');

	return 1;
}

export { getRolldownWasmLockfileIssues, runRolldownWasmLockfileCheck };
