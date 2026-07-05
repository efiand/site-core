import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { buildStaticPages } from './build-static-pages.js';
import { loadCreateApp } from './load-create-app.js';
import { ensureHostRuntimeDeps } from './postinstall.js';
import { resolveBinSpawn } from './resolve-bin.js';

const ROLLDOWN_CONFIG = 'rolldown.config.js';
const DEFAULT_CSS_GLOB = 'src/client/css/*.css';
const DEFAULT_CSS_OUT_DIR = 'public/bundles';

/** @type {(hostCwd?: string) => Promise<number>} */
async function buildHost(hostCwd = process.cwd()) {
	ensureHostRuntimeDeps(hostCwd);

	if (hostHasBundleBuild(hostCwd)) {
		runHostCli('rolldown', ['-c'], hostCwd);
		runHostCli('postcss', [DEFAULT_CSS_GLOB, '-d', DEFAULT_CSS_OUT_DIR], hostCwd);
	}

	const createApp = await loadCreateApp();

	return buildStaticPages({ createApp });
}

/** @type {(hostCwd: string) => boolean} */
function hostHasBundleBuild(hostCwd) {
	return existsSync(path.join(hostCwd, ROLLDOWN_CONFIG));
}

/** @type {(cliName: string, cliArgs: string[], hostCwd: string) => void} */
function runHostCli(cliName, cliArgs, hostCwd) {
	const { command, args: spawnArgs } = resolveBinSpawn(cliName, cliArgs, hostCwd);
	const result = spawnSync(command, spawnArgs, { cwd: hostCwd, stdio: 'inherit' });

	if (result.status !== 0) {
		process.exit(result.status ?? 1);
	}
}

export { buildHost, hostHasBundleBuild };
