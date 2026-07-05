import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseSiteCoreGitPin } from '../../common/lib/parse-site-core-git-pin.js';
import { resolveBinSpawn } from './resolve-bin.js';
import { restoreRolldownWasmLockfile } from './restore-rolldown-wasm-lockfile.js';
import { fetchLatestReleaseTag } from './upgrade-github-actions.js';

const SITE_CORE_WORKFLOW_USES = /(uses:\s*[\w.-]+\/site-core\/\.github\/workflows\/[\w.-]+\.yml)@[^\s#]+/gu;

/** @type {(cwd: string, specifier: string) => void} */
function reinstallSiteCore(cwd, specifier) {
	const packageArg = `site-core@${specifier}`;
	const { command, args } = resolveBinSpawn('npm', ['install', packageArg], cwd);
	const result = spawnSync(command, args, { cwd, stdio: 'inherit' });

	if (result.error) {
		console.error(`site-core-upgrade: npm install ${packageArg} — ${result.error.message}`);
		process.exit(1);
	}

	if (result.status !== 0) {
		process.exit(result.status ?? 1);
	}

	restoreRolldownWasmLockfile(cwd);
}

/** @type {(content: string, tag: string) => { changed: boolean, content: string }} */
function replaceSiteCoreWorkflowPins(content, tag) {
	let changed = false;
	const nextContent = content.replace(SITE_CORE_WORKFLOW_USES, (line, prefix) => {
		const nextLine = `${prefix}@${tag}`;

		if (nextLine !== line) {
			changed = true;
		}

		return nextLine;
	});

	return { changed, content: nextContent };
}

/** @type {(cwd?: string) => Promise<void>} */
async function upgradeSiteCorePin(cwd = process.cwd()) {
	const packageJsonPath = path.join(cwd, 'package.json');
	const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8'));
	const specifier = packageJson.dependencies?.['site-core'];

	if (!specifier) {
		return;
	}

	const gitPin = parseSiteCoreGitPin(specifier);

	if (!gitPin) {
		console.info('site-core-upgrade: site-core не git pin — skip bump');
		return;
	}

	const latestTag = await fetchLatestReleaseTag(gitPin.owner, gitPin.repo);
	let nextSpecifier = specifier;

	if (latestTag === gitPin.tag) {
		console.info(`site-core-upgrade: site-core уже на ${latestTag}, переустановка зависимостей`);
	} else {
		nextSpecifier = withSiteCoreTag(specifier, latestTag);
		packageJson.dependencies['site-core'] = nextSpecifier;
		writeFileSync(packageJsonPath, `${JSON.stringify(packageJson, null, '\t')}\n`);

		const workflowsDir = path.join(cwd, '.github', 'workflows');

		try {
			for (const fileName of readdirSync(workflowsDir).filter((entry) => entry.endsWith('.yml'))) {
				const filePath = path.join(workflowsDir, fileName);
				const source = readFileSync(filePath, 'utf8');
				const { changed, content } = replaceSiteCoreWorkflowPins(source, latestTag);

				if (changed) {
					writeFileSync(filePath, content);
					console.info(`${fileName}: site-core reusable workflows → @${latestTag}`);
				}
			}
		} catch {
			// consumer без .github/workflows
		}

		console.info(`site-core-upgrade: site-core ${gitPin.tag} → ${latestTag}`);
	}

	reinstallSiteCore(cwd, nextSpecifier);
	console.info('site-core-upgrade: закоммитьте package-lock.json — npm ci на Linux требует @emnapi/* до postinstall');
}

/** @type {(specifier: string, tag: string) => string} */
function withSiteCoreTag(specifier, tag) {
	return specifier.replace(/#[^/\s#]+$/u, `#${tag}`);
}

export { reinstallSiteCore, replaceSiteCoreWorkflowPins, upgradeSiteCorePin, withSiteCoreTag };
