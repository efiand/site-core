/// <reference path="../../types/index.d.ts" />

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseSiteCoreGitPin } from '../../common/lib/parse-site-core-git-pin.js';

const RESTORE_SCRIPT_PATH = 'tools/restore-rolldown-wasm-lockfile.js';

const RESTORE_SCRIPT_PATHS = [
	'common/lib/compare-semver.js',
	'tools/lib/restore-rolldown-wasm-lockfile.js',
	RESTORE_SCRIPT_PATH,
];

/** @type {(hostCwd: string, gitPin: SiteCoreGitPin) => Promise<void>} */
async function fetchAndRunRestoreScript(hostCwd, gitPin) {
	const localRestorePath = path.join(hostCwd, 'node_modules', 'site-core', RESTORE_SCRIPT_PATH);

	if (existsSync(localRestorePath)) {
		const result = spawnSync(process.execPath, [localRestorePath], { cwd: hostCwd, stdio: 'inherit' });

		if (result.status !== 0) {
			process.exit(result.status ?? 1);
		}

		return;
	}

	const tempDir = mkdtempSync(path.join(os.tmpdir(), 'site-core-restore-lock-'));
	const libUrl = `https://raw.githubusercontent.com/${gitPin.owner}/${gitPin.repo}/${gitPin.tag}/tools/lib/restore-rolldown-wasm-lockfile.js`;
	const libResponse = await fetch(libUrl);
	let scriptPath;

	if (libResponse.ok) {
		await fetchSiteCoreScriptTree(gitPin, RESTORE_SCRIPT_PATHS, tempDir);
		scriptPath = path.join(tempDir, RESTORE_SCRIPT_PATH);
	} else {
		const url = `https://raw.githubusercontent.com/${gitPin.owner}/${gitPin.repo}/${gitPin.tag}/${RESTORE_SCRIPT_PATH}`;
		const response = await fetch(url);

		if (!response.ok) {
			throw new Error(`pre-npm-ci-restore-lockfile: fetch failed ${url} (${response.status})`);
		}

		scriptPath = path.join(tempDir, 'restore-rolldown-wasm-lockfile.mjs');
		writeFileSync(scriptPath, await response.text());
	}

	const result = spawnSync(process.execPath, [scriptPath], { cwd: hostCwd, stdio: 'inherit' });

	if (result.status !== 0) {
		process.exit(result.status ?? 1);
	}
}

/** @type {(gitPin: SiteCoreGitPin, relativePaths: string[], tempDir: string) => Promise<void>} */
async function fetchSiteCoreScriptTree(gitPin, relativePaths, tempDir) {
	for (const relativePath of relativePaths) {
		const url = `https://raw.githubusercontent.com/${gitPin.owner}/${gitPin.repo}/${gitPin.tag}/${relativePath}`;
		const response = await fetch(url);

		if (!response.ok) {
			throw new Error(`pre-npm-ci-restore-lockfile: fetch failed ${url} (${response.status})`);
		}

		const scriptPath = path.join(tempDir, relativePath);

		mkdirSync(path.dirname(scriptPath), { recursive: true });
		writeFileSync(scriptPath, await response.text());
	}
}

/** @type {(hostCwd?: string) => Promise<void>} */
async function restoreLockfileBeforeNpmCi(hostCwd = process.cwd()) {
	const packageJsonPath = path.join(hostCwd, 'package.json');

	if (!existsSync(packageJsonPath)) {
		return;
	}

	const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8'));
	const gitPin = parseSiteCoreGitPin(packageJson.dependencies?.['site-core']);

	if (!gitPin) {
		return;
	}

	await fetchAndRunRestoreScript(hostCwd, gitPin);
}

export { restoreLockfileBeforeNpmCi };
