#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ensureHostRuntimeDeps } from './lib/postinstall.js';
import { resolveBinSpawn } from './lib/resolve-bin.js';

const siteCoreRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const devServer = path.join(siteCoreRoot, 'tools', 'lib', 'dev-server.js');
const hostCwd = process.cwd();
const isPreview = process.argv.includes('--preview');
const nodemonConfig = path.join(siteCoreRoot, 'config', 'nodemon.host.json');

/** @type {(name: string, args: string[]) => import('node:child_process').SpawnSyncReturns<Buffer | null>} */
function spawnCli(name, args) {
	const { command, args: spawnArgs } = resolveBinSpawn(name, args, hostCwd);
	const env = {
		...process.env,
		...(isPreview ? { PREVIEW: 'true' } : { DEV: 'true' }),
	};

	if (isPreview) {
		delete env.DEV;
	}

	return spawnSync(command, spawnArgs, {
		cwd: hostCwd,
		env,
		stdio: 'inherit',
	});
}

ensureHostRuntimeDeps(hostCwd);

if (isPreview) {
	const result = spawnCli('dotenvx', ['run', '--', process.execPath, devServer]);
	process.exit(result.status ?? 1);
}

const { args: nodemonArgs } = resolveBinSpawn('nodemon', ['--config', nodemonConfig, devServer], hostCwd);
const result = spawnCli('dotenvx', ['run', '--', process.execPath, ...nodemonArgs]);

process.exit(result.status ?? 1);
