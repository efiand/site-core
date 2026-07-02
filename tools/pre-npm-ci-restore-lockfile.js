#!/usr/bin/env node
/// <reference path="../types/index.d.ts" />

import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const RESTORE_SCRIPT_PATH = 'tools/restore-rolldown-wasm-lockfile.js';
const SITE_CORE_GIT_PIN = /^git\+(?:https|ssh):\/\/(?:git@)?github\.com\/([^/#]+)\/([^/#]+?)(?:\.git)?#([^/\s#]+)$/u;
const SITE_CORE_GITHUB_SHORTHAND = /^github:([^/#]+)\/([^/#]+)#([^/\s#]+)$/u;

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

/** @type {(specifier: string) => { owner: string, repo: string, tag: string } | null} */
function parseSiteCoreGitPin(specifier) {
	if (typeof specifier !== 'string') {
		return null;
	}

	const trimmed = specifier.trim();
	const match = trimmed.match(SITE_CORE_GIT_PIN) ?? trimmed.match(SITE_CORE_GITHUB_SHORTHAND);

	if (!match) {
		return null;
	}

	const [, owner, repo, tag] = match;

	return { owner, repo, tag };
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

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
	await preNpmCiRestoreLockfile();
}

export { fetchAndRunRestoreScript, parseSiteCoreGitPin, preNpmCiRestoreLockfile };
