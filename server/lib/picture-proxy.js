/// <reference path="../../types/index.d.ts" />

import { createReadStream } from 'node:fs';
import { access } from 'node:fs/promises';
import path from 'node:path';
import { getSiteConfig } from '#core/common/lib/site-config.js';
import { STATIC_MIME_TYPES } from '#core/common/lib/static-mime-types.js';

/** @type {(options?: CreatePictureProxyHandlerOptions) => NonNullable<CreateDevMiddlewareOptions['onStaticRequest']>} */
function createPictureProxyHandler({ pathnameSegment = '/pictures' } = {}) {
	return async function onPictureProxy({ ext, pathname, res }) {
		if (!pathname.includes(pathnameSegment)) {
			return false;
		}

		try {
			const relativePath = pathname.startsWith('/') ? pathname.slice(1) : pathname;
			const filePath = path.join(process.cwd(), relativePath);

			try {
				await access(filePath);
				res.writeHead(200, { 'Content-Type': STATIC_MIME_TYPES[ext] });
				createReadStream(filePath).pipe(res);
				return true;
			} catch {
				const { baseHost } = getSiteConfig();
				const pictureResponse = await fetch(`https://${baseHost}${pathname}`);

				if (pictureResponse.ok) {
					const arrayBuffer = await pictureResponse.arrayBuffer();
					res.writeHead(200, { 'Content-Type': STATIC_MIME_TYPES[ext] });
					res.end(Buffer.from(arrayBuffer));
					return true;
				}
			}
		} catch {
			return false;
		}

		return false;
	};
}

export { createPictureProxyHandler };
