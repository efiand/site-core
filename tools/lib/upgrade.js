/// <reference path="../../types/index.d.ts" />

import { execSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { runRolldownWasmLockfileCheck } from './check-rolldown-wasm-lockfile.js';
import { runHostPostinstall } from './postinstall.js';
import { readPackageJson } from './read-package-json.js';
import { syncBiomeCoreSchema } from './upgrade-biome-schema.js';
import { upgradeGitHubActions } from './upgrade-github-actions.js';
import { upgradeSiteCorePin } from './upgrade-site-core-pin.js';

/**
 * update-browserslist-db выбирает пакетный менеджер по факту lock-файла и проверяет
 * pnpm/bun раньше npm, флага «принудить npm» у него нет: чужой lock в корне уводит
 * обновление caniuse-lite в другой менеджер (pnpm падает на ERR_PNPM_IGNORED_BUILDS
 * и обрывает `npm run upgrade` до wasm-самопроверки и upgrades GitHub Actions).
 */
const FOREIGN_LOCKFILE_NAMES = ['bun.lock', 'bun.lockb', 'pnpm-lock.yaml', 'yarn.lock'];

const NON_REGISTRY_SPECIFIER_REGEXP = /^(?:git\+|git:|github:|file:|link:|workspace:|npm:|https?:)/u;

/** @type {(cwd: string) => string[]} */
function findForeignLockfiles(cwd) {
	const entryNames = new Set(readdirSync(cwd));

	return FOREIGN_LOCKFILE_NAMES.filter((fileName) => entryNames.has(fileName));
}

/** @type {(packages: Record<string, string>) => string[]} */
function getRegistryPackageNames(packages) {
	return Object.entries(packages)
		.filter(([, version]) => isRegistryDependency(version))
		.map(([name]) => name);
}

/** @type {(version: string) => boolean} */
function isRegistryDependency(version) {
	return typeof version === 'string' && !NON_REGISTRY_SPECIFIER_REGEXP.test(version.trim());
}

/** @type {(cwd?: string) => Promise<void>} */
async function runUpgrade(cwd = process.cwd()) {
	await upgradeSiteCorePin(cwd);
	upgradeRegistryDependencies(cwd);
	syncBiomeCoreSchema(cwd);
	const foreignLockfiles = findForeignLockfiles(cwd);

	if (foreignLockfiles.length) {
		console.warn(
			`site-core-upgrade: рядом с package-lock.json лежат ${foreignLockfiles.join(', ')} — update-browserslist-db обновит caniuse-lite через них, а не через npm. Удалите чужой lock.`,
		);
	}

	execSync('npx update-browserslist-db@latest --yes', {
		cwd,
		env: { ...process.env, BROWSERSLIST_IGNORE_OLD_DATA: 'true' },
		stdio: 'inherit',
	});
	// Диагностика после установки: частично вырезанное wasm-поддерево ломает `npm ci`
	// на Linux ещё до postinstall, а чинится оно повторной установкой.
	runRolldownWasmLockfileCheck(cwd);
	runHostPostinstall(cwd);
	await upgradeGitHubActions();
}

/** @type {(cwd: string) => void} */
function upgradeRegistryDependencies(cwd) {
	const { dependencies = {}, devDependencies = {} } = readPackageJson(cwd);
	/** @type {[Record<string, string>, string][]} */
	const dependencyGroups = [
		[dependencies, ''],
		[devDependencies, 'D'],
	];

	for (const [packages, devFlag] of dependencyGroups) {
		const names = getRegistryPackageNames(packages);

		if (!names.length) {
			continue;
		}

		execSync(`npm i -${devFlag}E ${names.map((name) => `${name}@latest`).join(' ')}`, { cwd, stdio: 'inherit' });
	}
}

export { findForeignLockfiles, getRegistryPackageNames, isRegistryDependency, runUpgrade };
