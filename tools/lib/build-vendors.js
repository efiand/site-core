import { spawnSync } from 'node:child_process';
import { existsSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveBinSpawn } from './resolve-bin.js';

const HOST_VENDORS_CONFIG = 'rolldown.vendors.config.js';
const toolsDir = path.dirname(fileURLToPath(import.meta.url));
const coreRoot = path.dirname(path.dirname(toolsDir));

/** @type {(hostCwd: string) => void} */
function buildDefaultVendors(hostCwd) {
	const tinymceEntry = path.join(coreRoot, 'client/vendors/tinymce.js').replace(/\\/g, '/');
	const tmpConfig = path.join(hostCwd, '.site-core-vendors.mjs');

	writeFileSync(
		tmpConfig,
		/* js */ `import { defineConfig } from 'rolldown';

export default defineConfig({
	input: '${tinymceEntry}',
	output: { file: 'public/vendors/tinymce.js', format: 'iife', minify: true },
});
`,
	);
	runHostCli('rolldown', ['-c', tmpConfig], hostCwd);
	rmSync(tmpConfig, { force: true });
}

/** @type {(hostCwd: string) => void} */
function buildOxideSkin(hostCwd) {
	const oxideCss = path.join(coreRoot, 'client/css/vendors/oxide/skin.css');

	if (!existsSync(oxideCss)) {
		return;
	}

	runHostCli(
		'postcss',
		[oxideCss, '-d', 'public/vendors/skins/ui/oxide'],
		hostCwd,
		'PostCSS: oxide skin → public/vendors/skins/ui/oxide',
	);
}

/** @type {(hostCwd?: string) => void} */
function buildVendors(hostCwd = process.cwd()) {
	const hostConfig = path.join(hostCwd, HOST_VENDORS_CONFIG);

	if (existsSync(hostConfig)) {
		runHostCli('rolldown', ['-c', HOST_VENDORS_CONFIG], hostCwd);
	} else {
		buildDefaultVendors(hostCwd);
	}

	buildOxideSkin(hostCwd);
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

export { buildVendors };
