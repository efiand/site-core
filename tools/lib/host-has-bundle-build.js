import { existsSync } from 'node:fs';
import path from 'node:path';

const ROLLDOWN_CONFIG = 'rolldown.config.js';

/** @type {(hostCwd: string) => boolean} */
function hostHasBundleBuild(hostCwd) {
	return existsSync(path.join(hostCwd, ROLLDOWN_CONFIG));
}

export { ROLLDOWN_CONFIG, hostHasBundleBuild };
