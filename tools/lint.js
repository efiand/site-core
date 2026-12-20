#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runLintStaticCheck } from './lib/lint-static-check.js';
import { resolveBinSpawn } from './lib/resolve-bin.js';

const hostCwd = process.cwd();
const cliArgs = process.argv.slice(2);
const isWrite = cliArgs.includes('--write');
const biomeArgs = ['check', ...cliArgs.filter((arg) => arg !== '--write')];

/** @type {(name: string, args: string[]) => void} */
function runBin(name, args) {
	const { command, args: spawnArgs } = resolveBinSpawn(name, args, hostCwd);
	const result = spawnSync(command, spawnArgs, { cwd: hostCwd, stdio: 'inherit' });

	if (result.status !== 0) {
		process.exit(result.status ?? 1);
	}
}

/** @type {(cwd: string) => void} */
function runTypographyCheck(cwd) {
	const script = fileURLToPath(new URL('./check-typography.js', import.meta.url));
	const result = spawnSync(process.execPath, [script], { cwd, stdio: 'inherit' });

	process.exit(result.status ?? 0);
}

runLintStaticCheck(hostCwd);
runBin('biome', biomeArgs);

// Типографическая проверка — часть lint:fix (--write): тексты app/ сверяются с typograf.
if (isWrite) {
	runTypographyCheck(hostCwd);
}
