import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runChangelogReleaseCheck } from './check-changelog-release.js';
import { runConstOrderCheck } from './check-const-order.js';
import { runCssHexCheck } from './check-css-hex.js';
import { runCssStructureCheck } from './check-css-structure.js';
import { runCssTextDecorationCheck } from './check-css-text-decoration.js';
import { runExamplePinCheck } from './check-example-pin.js';
import { runFunctionOrderCheck } from './check-function-order.js';
import { runLangMarkerCheck } from './check-lang-markers.js';
import { runRegexpNamingCheck } from './check-naming.js';
import { runRolldownWasmLockfileCheck } from './check-rolldown-wasm-lockfile.js';
import { runSuiteLanguageCheck } from './check-suite-language.js';
import { runTypeOrderCheck } from './check-type-order.js';
import { runTypeCheck } from './type-check.js';

const siteCoreRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/** @type {(cwd: string, options?: { ensureGeneratedFonts?: boolean }) => void} */
function runLintStaticCheck(cwd, { ensureGeneratedFonts = false } = {}) {
	if (ensureGeneratedFonts) {
		runNodeScript('tools/ensure-generated-fonts.js', cwd);
	}

	runChangelogReleaseCheck(cwd);
	runTypeCheck(cwd);

	if (runExamplePinCheck(cwd) !== 0) {
		process.exit(1);
	}

	runFunctionOrderCheck(cwd);
	runConstOrderCheck(cwd);
	runTypeOrderCheck(cwd);

	if (runRegexpNamingCheck(cwd) !== 0) {
		process.exit(1);
	}

	if (runLangMarkerCheck(cwd) !== 0) {
		process.exit(1);
	}

	if (runSuiteLanguageCheck(cwd) !== 0) {
		process.exit(1);
	}

	if (runRolldownWasmLockfileCheck(cwd) !== 0) {
		process.exit(1);
	}

	if (runCssHexCheck(cwd) !== 0) {
		process.exit(1);
	}

	if (runCssStructureCheck(cwd) !== 0) {
		process.exit(1);
	}

	if (runCssTextDecorationCheck(cwd) !== 0) {
		process.exit(1);
	}
}

/** @type {(scriptRel: string, cwd: string) => void} */
function runNodeScript(scriptRel, cwd) {
	const result = spawnSync(process.execPath, [path.join(siteCoreRoot, scriptRel)], {
		cwd,
		stdio: 'inherit',
	});

	if (result.status !== 0) {
		process.exit(result.status ?? 1);
	}
}

export { runLintStaticCheck };
