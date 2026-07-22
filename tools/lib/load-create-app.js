import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { getSiteConfig } from '#core/common/lib/site-config.js';
import { closeDbPool } from '#core/server/lib/db.js';
import { closeApp as closeHttpServer } from '#core/server/lib/http-server.js';
import { ensureHostRuntimeDeps } from './postinstall.js';

/** @type {() => Promise<LoadHostAppResult>} */
async function loadCreateApp() {
	ensureHostRuntimeDeps(process.cwd());

	const appRel = process.env.SITE_CORE_APP ?? 'app/server/lib/app.js';
	const appUrl = pathToFileURL(path.resolve(process.cwd(), appRel)).href;
	const mod = await import(appUrl);

	if (typeof mod.createApp !== 'function') {
		throw new Error(`"${appRel}" must export createApp()`);
	}

	const closeApp =
		typeof mod.closeApp === 'function'
			? mod.closeApp
			: /** @type {(server?: import('node:http').Server) => Promise<void>} */ async (server) => {
					await closeHttpServer(server);

					if (getSiteConfig().hasDb) {
						await closeDbPool();
					}
				};

	return { closeApp, createApp: mod.createApp };
}

export { loadCreateApp };
