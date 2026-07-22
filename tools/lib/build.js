import { spawnSync } from 'node:child_process';
import { buildStaticPages } from './build-static-pages.js';
import { hostHasBundleBuild } from './host-has-bundle-build.js';
import { loadCreateApp } from './load-create-app.js';
import { ensureHostRuntimeDeps } from './postinstall.js';
import { resolveBinSpawn } from './resolve-bin.js';

const DEFAULT_CSS_GLOB = 'src/client/css/*.css';
const DEFAULT_CSS_OUT_DIR = 'public/bundles';

/** @type {(hostCwd?: string) => Promise<number>} */
async function buildHost(hostCwd = process.cwd()) {
	ensureHostRuntimeDeps(hostCwd);

	if (hostHasBundleBuild(hostCwd)) {
		runHostCli('rolldown', ['-c'], hostCwd);
		runHostCli(
			'postcss',
			[DEFAULT_CSS_GLOB, '-d', DEFAULT_CSS_OUT_DIR],
			hostCwd,
			`PostCSS: ${DEFAULT_CSS_GLOB} → ${DEFAULT_CSS_OUT_DIR}`,
		);
	}

	console.info('Загрузка приложения…');
	const { closeApp, createApp } = await loadCreateApp();

	console.info('Статическая генерация HTML…');

	return buildStaticPages({ closeApp, createApp });
}

/** @type {(cliName: string, cliArgs: string[], hostCwd: string, label?: string) => void} */
function runHostCli(cliName, cliArgs, hostCwd, label) {
	if (label) {
		console.info(label);
	}

	const { command, args: spawnArgs } = resolveBinSpawn(cliName, cliArgs, hostCwd);
	const result = spawnSync(command, spawnArgs, { cwd: hostCwd, stdio: 'inherit' });

	if (result.status !== 0) {
		process.exit(result.status ?? 1);
	}
}

export { buildHost, hostHasBundleBuild };
