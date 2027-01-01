import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import {
	SITE_CORE_PACKAGE_NAME,
	getSiteCoreDependency,
	parseSiteCoreGitPin,
} from '../../common/lib/parse-site-core-git-pin.js';
import { PACKAGE_FILE, readPackageJson } from './read-package-json.js';
import { resolveBinSpawn } from './resolve-bin.js';
import { fetchLatestReleaseTag } from './upgrade-github-actions.js';

const SITE_CORE_WORKFLOW_USES_REGEXP = /(uses:\s*[\w.-]+\/site-core\/\.github\/workflows\/[\w.-]+\.yml)@[^\s#]+/gu;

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
}

/** @type {(specifier: string, tag: string) => string} */
function replaceSiteCoreTag(specifier, tag) {
	return specifier.replace(/#[^/\s#]+$/u, `#${tag}`);
}

/** @type {(content: string, tag: string) => { changed: boolean, content: string }} */
function replaceSiteCoreWorkflowPins(content, tag) {
	let changed = false;
	const nextContent = content.replace(SITE_CORE_WORKFLOW_USES_REGEXP, (line, prefix) => {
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
	const packageJsonPath = path.join(cwd, PACKAGE_FILE);
	const packageJson = readPackageJson(cwd);
	const specifier = getSiteCoreDependency(packageJson);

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
		nextSpecifier = replaceSiteCoreTag(specifier, latestTag);

		if (packageJson.dependencies) {
			packageJson.dependencies[SITE_CORE_PACKAGE_NAME] = nextSpecifier;
		}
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
	console.info('site-core-upgrade: закоммитьте package.json и package-lock.json');
}

export { reinstallSiteCore, replaceSiteCoreTag, replaceSiteCoreWorkflowPins, upgradeSiteCorePin };
