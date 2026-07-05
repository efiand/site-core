import { generateHostFonts } from './generate-host-fonts.js';
import { installHostPreCommit } from './install-pre-commit.js';
import { linkDevConfig, linkHostCoreCss } from './link-dev-config.js';
import { restoreRolldownWasmLockfile } from './restore-rolldown-wasm-lockfile.js';

/** @type {(hostRoot: string) => void} */
function ensureHostRuntimeDeps(hostRoot) {
	linkHostCoreCss(hostRoot);
	generateHostFonts(hostRoot);
}

/** @type {(hostRoot: string) => void} */
function runHostPostinstall(hostRoot) {
	linkDevConfig(hostRoot);
	ensureHostRuntimeDeps(hostRoot);
	installHostPreCommit(hostRoot);
	restoreRolldownWasmLockfile(hostRoot);
}

export { ensureHostRuntimeDeps, runHostPostinstall };
