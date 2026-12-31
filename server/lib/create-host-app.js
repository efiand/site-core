/// <reference path="../../types/index.d.ts" />

import { closeDbPool } from '#core/server/lib/db.js';
import { createDevMiddleware } from '#core/server/lib/dev-middleware.js';
import { closeApp as closeHttpServer, createHttpServer, getAppHost, waitForApp } from '#core/server/lib/http-server.js';
import { createPictureProxyHandler } from '#core/server/lib/picture-proxy.js';
import { createStandardRouteDispatcher } from '#core/server/lib/route-dispatcher.js';

/** @type {(options: CreateHostAppOptions) => CreateHostAppResult} */
function createHostApp({
	hasPagesCache = false,
	isJwtAuth = false,
	isPictureProxy = false,
	renderErrorPage,
	renderPage,
}) {
	/** @type {(server?: import('node:http').Server) => Promise<void>} */
	async function closeApp(server) {
		await closeHttpServer(server);
		await closeDbPool();
	}

	/** @type {(options?: CreateAppOptions) => import('node:http').Server} */
	function createApp({ isQuiet = false, middleware, port } = {}) {
		const devMiddleware = createDevMiddleware({
			onStaticRequest: isPictureProxy ? createPictureProxyHandler() : undefined,
		});

		return createHttpServer({
			dispatch: createStandardRouteDispatcher({
				hasPagesCache,
				isJwtAuth,
				isQuiet,
				renderErrorPage,
				renderPage,
			}),
			isQuiet,
			middleware: middleware ?? devMiddleware,
			port,
			renderErrorPage,
			renderPage,
		});
	}

	return { closeApp, createApp, getAppHost, waitForApp };
}

export { createHostApp };
