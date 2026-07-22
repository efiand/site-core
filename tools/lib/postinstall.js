import { generateHostFonts, resolveCoreRoot } from './generate-host-fonts.js';
import { generateSiteCoreVersion } from './generate-site-core-version.js';
import { generateVendorVersions } from './generate-vendor-versions.js';
import { installHostPreCommit } from './install-pre-commit.js';
import { linkDevConfig, linkHostCoreCss } from './link-dev-config.js';
import { restoreRolldownWasmLockfile } from './restore-rolldown-wasm-lockfile.js';

/** @type {(hostRoot: string) => void} */
function ensureHostRuntimeDeps(hostRoot) {
	const coreRoot = resolveCoreRoot(hostRoot);

	linkHostCoreCss(hostRoot);
	generateHostFonts(hostRoot);
	generateSiteCoreVersion(coreRoot);
	generateVendorVersions(coreRoot);
}

/** @type {(hostRoot: string) => void} */
function runHostPostinstall(hostRoot) {
	linkDevConfig(hostRoot);
	ensureHostRuntimeDeps(hostRoot);
	installHostPreCommit(hostRoot);
	restoreRolldownWasmLockfile(hostRoot);
}

export { ensureHostRuntimeDeps, runHostPostinstall };
