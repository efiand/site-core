/// <reference path="../types/index.d.ts" />

import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const WASM_BINDING_KEY = 'node_modules/@rolldown/binding-wasm32-wasi';

/** @type {(name: string, version: string, sourceEntry?: PackageLockEntry) => PackageLockEntry} */
function buildLockEntry(name, version, sourceEntry) {
	if (sourceEntry?.resolved && sourceEntry?.integrity) {
		return buildLockEntryFromSource(version, sourceEntry);
	}

	const meta = fetchPackageMeta(name, version);
	const { dependencies } = meta;

	/** @type {[string, unknown][]} */
	const fields = [
		['version', version],
		['resolved', meta.dist.tarball],
		['integrity', meta.dist.integrity],
		['dev', true],
		['license', meta.license || 'MIT'],
		['optional', true],
		['peer', true],
	];

	if (dependencies) {
		fields.push(['dependencies', sortDependencyRecord(dependencies)]);
	}

	return Object.fromEntries(fields);
}

/** @type {(version: string, sourceEntry: PackageLockEntry) => PackageLockEntry} */
function buildLockEntryFromSource(version, sourceEntry) {
	/** @type {[string, unknown][]} */
	const fields = [
		['version', version],
		['resolved', sourceEntry.resolved],
		['integrity', sourceEntry.integrity],
		['dev', true],
		['license', sourceEntry.license || 'MIT'],
		['optional', true],
		['peer', true],
	];

	if (sourceEntry.dependencies && typeof sourceEntry.dependencies === 'object') {
		fields.push([
			'dependencies',
			sortDependencyRecord(/** @type {Record<string, string>} */ (sourceEntry.dependencies)),
		]);
	}

	return Object.fromEntries(fields);
}

/** @type {(name: string, version: string, sourceEntry?: PackageLockEntry) => PackageLockEntry} */
function buildNestedLockEntry(name, version, sourceEntry) {
	if (sourceEntry?.resolved && sourceEntry?.integrity) {
		return buildNestedLockEntryFromSource(version, sourceEntry);
	}

	const meta = fetchPackageMeta(name, version);
	const { dependencies } = meta;

	/** @type {[string, unknown][]} */
	const fields = [
		['version', version],
		['resolved', meta.dist.tarball],
		['integrity', meta.dist.integrity],
		['license', meta.license || 'MIT'],
		['optional', true],
	];

	if (dependencies) {
		fields.push(['dependencies', sortDependencyRecord(dependencies)]);
	}

	return Object.fromEntries(fields);
}

/** @type {(version: string, sourceEntry: PackageLockEntry) => PackageLockEntry} */
function buildNestedLockEntryFromSource(version, sourceEntry) {
	/** @type {[string, unknown][]} */
	const fields = [
		['version', version],
		['resolved', sourceEntry.resolved],
		['integrity', sourceEntry.integrity],
		['license', sourceEntry.license || 'MIT'],
		['optional', true],
	];

	if (sourceEntry.dependencies && typeof sourceEntry.dependencies === 'object') {
		fields.push([
			'dependencies',
			sortDependencyRecord(/** @type {Record<string, string>} */ (sourceEntry.dependencies)),
		]);
	}

	return Object.fromEntries(fields);
}

/** @type {(packageName: string) => string} */
function fetchLatestPackageVersion(packageName) {
	return JSON.parse(execSync(`npm view ${packageName} version --json`, { encoding: 'utf8' }));
}

/** @type {(name: string, version: string) => NpmPackageMeta} */
function fetchPackageMeta(name, version) {
	return JSON.parse(execSync(`npm view ${name}@${version} --json`, { encoding: 'utf8' }));
}

/** @type {(lock: { packages: PackageLockPackages }, packageName: string, version: string, excludeKey?: string) => PackageLockEntry | undefined} */
function findEmnapiSourceEntry(lock, packageName, version, excludeKey) {
	for (const [key, entry] of Object.entries(lock.packages)) {
		if (key === excludeKey || entry?.version !== version || !entry?.resolved || !entry?.integrity) {
			continue;
		}

		if (key === `node_modules/${packageName}` || key.endsWith(`/node_modules/${packageName}`)) {
			return entry;
		}
	}

	return undefined;
}

/** @type {(packages: PackageLockPackages, key: string, entry: PackageLockEntry) => PackageLockPackages} */
function insertPackageInKeyOrder(packages, key, entry) {
	const { [key]: _removedEntry, ...rest } = packages;
	/** @type {PackageLockPackages} */
	const result = {};
	let isInserted = false;

	for (const [packageKey, packageEntry] of Object.entries(rest)) {
		if (!isInserted && packageKey > key) {
			result[key] = entry;
			isInserted = true;
		}

		result[packageKey] = packageEntry;
	}

	if (!isInserted) {
		result[key] = entry;
	}

	return result;
}

/** @type {(entry: PackageLockEntry, version: string) => boolean} */
function isCanonicalLockEntry(entry, version) {
	if (!entry || entry.version !== version || Object.keys(entry)[0] !== 'version') {
		return false;
	}

	const { dependencies } = entry;

	if (!dependencies || typeof dependencies !== 'object') {
		return !dependencies;
	}

	const dependencyKeys = Object.keys(dependencies);

	return dependencyKeys.every((key, index) => key === [...dependencyKeys].sort()[index]);
}

/** @type {(entry: PackageLockEntry, version: string) => boolean} */
function isCanonicalNestedLockEntry(entry, version) {
	if (!entry || entry.version !== version || Object.keys(entry)[0] !== 'version') {
		return false;
	}

	if (entry.dev || entry.peer) {
		return false;
	}

	const { dependencies } = entry;

	if (!dependencies || typeof dependencies !== 'object') {
		return !dependencies;
	}

	const dependencyKeys = Object.keys(dependencies);

	return dependencyKeys.every((key, index) => key === [...dependencyKeys].sort()[index]);
}

/** @type {(left: string, right: string) => boolean} */
function isNewerVersion(left, right) {
	const leftParts = left.split('.').map(Number);
	const rightParts = right.split('.').map(Number);

	for (let index = 0; index < Math.max(leftParts.length, rightParts.length); index++) {
		const leftPart = leftParts[index] ?? 0;
		const rightPart = rightParts[index] ?? 0;

		if (leftPart !== rightPart) {
			return leftPart > rightPart;
		}
	}

	return false;
}

/** @type {(lock: { packages: PackageLockPackages }, packageName: string) => boolean} */
function lockfileHasSemverRangeForPackage(lock, packageName) {
	for (const packageEntry of Object.values(lock.packages)) {
		const dependencies = packageEntry?.dependencies;

		if (dependencies && typeof dependencies === 'object') {
			const dependencyRange = /** @type {Record<string, string>} */ (dependencies)[packageName];

			if (typeof dependencyRange === 'string' && /^[\^~]/u.test(dependencyRange)) {
				return true;
			}
		}

		const peerDependencies = packageEntry?.peerDependencies;

		if (peerDependencies && typeof peerDependencies === 'object') {
			const peerRange = /** @type {Record<string, string>} */ (peerDependencies)[packageName];

			if (typeof peerRange === 'string' && /^[\^~]/u.test(peerRange)) {
				return true;
			}
		}
	}

	return false;
}

/** @type {() => string} */
function resolveHostCwd() {
	const initCwd = process.env.INIT_CWD;

	if (initCwd) {
		return initCwd;
	}

	return process.cwd();
}

/** @type {(packageName: string, pinnedVersion: string, lock: { packages: PackageLockPackages }, fetchLatest?: (packageName: string) => string) => string} */
function resolveTopLevelEmnapiVersion(packageName, pinnedVersion, lock, fetchLatest = fetchLatestPackageVersion) {
	if (!lockfileHasSemverRangeForPackage(lock, packageName)) {
		return pinnedVersion;
	}

	const latestVersion = fetchLatest(packageName);

	return isNewerVersion(latestVersion, pinnedVersion) ? latestVersion : pinnedVersion;
}

/**
 * npm i на текущей ОС вырезает optional wasm-зависимости rolldown (@emnapi/*) из lockfile.
 * Дописываем их по версиям из @rolldown/binding-wasm32-wasi — package.json не трогаем.
 *
 * @type {(hostCwd?: string) => void}
 */
function restoreRolldownWasmLockfile(hostCwd = resolveHostCwd()) {
	const packageLockPath = path.join(hostCwd, 'package-lock.json');

	if (!existsSync(packageLockPath)) {
		return;
	}

	const lock = JSON.parse(readFileSync(packageLockPath, 'utf8'));
	const wasmBinding = lock.packages[WASM_BINDING_KEY];

	if (!wasmBinding?.dependencies) {
		return;
	}

	const { '@emnapi/core': coreVersion, '@emnapi/runtime': runtimeVersion } = wasmBinding.dependencies;

	for (const [packageName, pinnedVersion] of [
		['@emnapi/core', coreVersion],
		['@emnapi/runtime', runtimeVersion],
	]) {
		const nestedKey = `${WASM_BINDING_KEY}/node_modules/${packageName}`;
		const nestedExisting = lock.packages[nestedKey];

		if (!isCanonicalNestedLockEntry(nestedExisting, pinnedVersion)) {
			const nestedSource = findEmnapiSourceEntry(lock, packageName, pinnedVersion, nestedKey);
			lock.packages = insertPackageInKeyOrder(
				lock.packages,
				nestedKey,
				buildNestedLockEntry(packageName, pinnedVersion, nestedSource),
			);
		}

		const topLevelVersion = resolveTopLevelEmnapiVersion(packageName, pinnedVersion, lock);
		const topLevelKey = `node_modules/${packageName}`;
		const topLevelExisting = lock.packages[topLevelKey];

		if (isCanonicalLockEntry(topLevelExisting, topLevelVersion)) {
			continue;
		}

		const nested = lock.packages[nestedKey];
		const topLevelSource =
			nested?.version === topLevelVersion
				? nested
				: findEmnapiSourceEntry(lock, packageName, topLevelVersion, topLevelKey);
		lock.packages = insertPackageInKeyOrder(
			lock.packages,
			topLevelKey,
			buildLockEntry(packageName, topLevelVersion, topLevelSource),
		);
	}

	writeFileSync(packageLockPath, `${JSON.stringify(lock, null, '\t')}\n`);
}

/** @type {(dependencies: Record<string, string>) => Record<string, string>} */
function sortDependencyRecord(dependencies) {
	return Object.fromEntries(
		Object.keys(dependencies)
			.sort()
			.map((dependencyName) => [dependencyName, dependencies[dependencyName]]),
	);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
	restoreRolldownWasmLockfile();
}

export {
	isNewerVersion,
	lockfileHasSemverRangeForPackage,
	resolveHostCwd,
	resolveTopLevelEmnapiVersion,
	restoreRolldownWasmLockfile,
};
