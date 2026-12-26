#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { runTypographyCheck } from './lib/check-typography.js';
import { runMarkdownLint } from './lib/lint-markdown.js';
import { runLintStaticCheck } from './lib/lint-static-check.js';
import { resolveBinSpawn } from './lib/resolve-bin.js';

const hostCwd = process.cwd();
const cliArgs = process.argv.slice(2);
const isWrite = cliArgs.includes('--write');

/** @type {(name: string, args: string[]) => void} */
function runBin(name, args) {
	const { command, args: spawnArgs } = resolveBinSpawn(name, args, hostCwd);
	const result = spawnSync(command, spawnArgs, { cwd: hostCwd, stdio: 'inherit' });

	if (result.status !== 0) {
		process.exit(result.status ?? 1);
	}
}

runLintStaticCheck(hostCwd);
runBin('biome', ['check', ...cliArgs]);

// Markdown: проверка в обеих ветках, `--write` прогоняет markdownlint-cli2 с `--fix`.
const markdownStatus = await runMarkdownLint(hostCwd, { isWrite });

// Типографика app/ хоста: проверка в обеих ветках, --write дополнительно применяет
// безопасные замены (см. tools/lib/check-typography.js).
const typographyStatus = runTypographyCheck(hostCwd, { isWrite });

process.exit(markdownStatus === 0 && typographyStatus === 0 ? 0 : 1);
