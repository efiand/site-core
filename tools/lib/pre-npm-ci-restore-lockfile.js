/// <reference path="../../types/index.d.ts" />

import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseSiteCoreGitPin } from '../../common/lib/parse-site-core-git-pin.js';

const RESTORE_SCRIPT_PATH = 'tools/restore-rolldown-wasm-lockfile.js';

/** @type {(hostCwd: string, gitPin: { owner: string, repo: string, tag: string }) => Promise<void>} */
async function fetchAndRunRestoreScript(hostCwd, gitPin) {
	const localRestorePath = path.join(hostCwd, 'node_modules', 'site-core', RESTORE_SCRIPT_PATH);

	if (existsSync(localRestorePath)) {
		const result = spawnSync(process.execPath, [localRestorePath], { cwd: hostCwd, stdio: 'inherit' });

		if (result.status !== 0) {
			process.exit(result.status ?? 1);
		}

		return;
	}

	const url = `https://raw.githubusercontent.com/${gitPin.owner}/${gitPin.repo}/${gitPin.tag}/${RESTORE_SCRIPT_PATH}`;
	const response = await fetch(url);

	if (!response.ok) {
		throw new Error(`pre-npm-ci-restore-lockfile: fetch failed ${url} (${response.status})`);
	}

	const tempDir = mkdtempSync(path.join(os.tmpdir(), 'site-core-restore-lock-'));
	const scriptPath = path.join(tempDir, 'restore-rolldown-wasm-lockfile.mjs');

	writeFileSync(scriptPath, await response.text());

	const result = spawnSync(process.execPath, [scriptPath], { cwd: hostCwd, stdio: 'inherit' });

	if (result.status !== 0) {
		process.exit(result.status ?? 1);
	}
}

/** @type {(hostCwd?: string) => Promise<void>} */
async function preNpmCiRestoreLockfile(hostCwd = process.cwd()) {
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

export { fetchAndRunRestoreScript, preNpmCiRestoreLockfile };
