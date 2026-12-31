/// <reference path="../../types/index.d.ts" />

import { PRIVATE_NO_STORE } from '#core/common/constants/cache-control.js';
import { log } from '#core/common/lib/log.js';
import { getSiteConfig } from '#core/common/lib/site-config.js';
import { verifyAuthToken } from '#core/server/lib/auth.js';
import { getPageFromCache, recordPagesCache } from '#core/server/lib/pages-cache.js';
import { getRequestBody } from '#core/server/lib/request.js';

/** @type {(options: CreateStandardRouteDispatcherOptions) => ServerMiddleware} */
function createStandardRouteDispatcher({
	getAuthRedirect = () => '/admin/auth',
	hasPagesCache = false,
	isJwtAuth = false,
	isQuiet = false,
	renderErrorPage,
	renderPage,
	requireAuthForPath = defaultRequireAuthForPath,
	resolveRequest,
}) {
	const getRequest = resolveRequest ?? defaultResolveRequest;

	/** @type {(error: unknown, url: URL, pathname: string, context: Record<string, unknown>) => Promise<{ statusCode: number; template: string }>} */
	async function handleError(error, url, pathname, context) {
		let message = 'На сервере произошла ошибка.';
		let statusCode = 500;

		if (error instanceof Error) {
			if (typeof error.cause === 'number') {
				statusCode = error.cause;
			}
			if (getSiteConfig().isDev || statusCode !== 500) {
				({ message } = error);
			}
		}

		if (!isQuiet && !url.pathname?.startsWith('/__') && statusCode >= 500) {
			log.error(`❌ [HTTP ERROR ${statusCode} | ${url.href}]`, error);
		}

		const template = await renderPage({
			description: 'Страница ошибок.',
			heading: `Ошибка ${statusCode}`,
			pageTemplate: renderErrorPage(statusCode, message),
			pathname,
			...context,
		});

		return { statusCode, template };
	}

	/** @type {ServerMiddleware} */
	async function dispatch(req, res) {
		const { host, routes } = getSiteConfig();

		if (!routes) {
			throw new Error('Routes not configured');
		}

		const { method = 'GET' } = req;
		const url = new URL(req.url ?? '/', host || 'http://localhost');
		const { context = {}, pathname } = getRequest(url);
		const { id, params, routeKey } = resolveRoute(pathname, routes);
		const route = routes[routeKey];

		let contentType = 'text/html; charset=utf-8';
		let template = '';
		let statusCode = 200;
		let redirect = '';
		let isAuthorized = false;
		const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');

		try {
			if (isJwtAuth) {
				isAuthorized = verifyAuthToken(req);

				if (requireAuthForPath(pathname) && !isAuthorized) {
					redirect = getAuthRedirect(pathname);
					statusCode = 302;
					res.statusCode = statusCode;
					res.setHeader('Cache-Control', PRIVATE_NO_STORE);
					res.setHeader('Location', redirect);
					res.end();
					return;
				}
			}

			if (!route) {
				throw new Error('Страница не найдена.', { cause: 404 });
			}

			if (!route[method]) {
				if (method === 'HEAD' && route.GET) {
					route.HEAD = route.GET;
				} else {
					throw new Error('Method not allowed!', { cause: 405 });
				}
			}

			const body = await getRequestBody(req);
			const isCanonical = Object.keys(body).length === 0;
			const isFragment = Object.keys(body).length === 1 && body.fragment !== undefined;
			const needCache = hasPagesCache && !isAuthorized && !isAdmin && (isCanonical || isFragment);

			/** @type {PageCache | null} */
			let cache = null;
			if (needCache) {
				cache = getPageFromCache(url.pathname, isFragment);
			}

			if (cache) {
				({ contentType, template } = cache);
			} else {
				const routeData = await route[method]({ body, id, isAuthorized, req, res, ...params, ...context });
				({ contentType = 'text/html; charset=utf-8', redirect = '', statusCode = 200, template = '' } = routeData);

				if (routeData.page) {
					template = await renderPage({ ...routeData.page, ...context, isAuthorized, pathname });
				}

				if (needCache) {
					recordPagesCache(url.pathname, { contentType, template }, isFragment);
				}
			}
		} catch (error) {
			({ statusCode, template } = await handleError(error, url, pathname, { ...context, isAuthorized }));
		}

		// Персональный HTML (админка, авторизованный рендер, ?preview) — тот же признак,
		// что у needCache выше: по нему и nginx, и /sw.js понимают, что ответ несъёмный.
		if (isAdmin || isAuthorized) {
			res.setHeader('Cache-Control', PRIVATE_NO_STORE);
		}

		if (redirect) {
			if (statusCode === 200) {
				statusCode = 302;
			}
			res.setHeader('Location', redirect);
		} else {
			res.setHeader('Content-Type', contentType);
		}

		res.statusCode = statusCode;
		res.end(method === 'HEAD' ? '' : template);
	}

	return dispatch;
}

/** @type {(pathname: string) => boolean} */
function defaultRequireAuthForPath(pathname) {
	return (pathname === '/admin' || pathname.startsWith('/admin/')) && pathname !== '/admin/auth';
}

/** @type {ResolveRequest} */
function defaultResolveRequest(url) {
	return { pathname: url.pathname };
}

/** @type {(prefix: string, urlPathname: string) => { isPrefixed: boolean; pathname: string }} */
function resolvePathnamePrefix(prefix, urlPathname) {
	const isPrefixed = urlPathname === prefix || urlPathname.startsWith(`${prefix}/`);

	if (!isPrefixed) {
		return { isPrefixed: false, pathname: urlPathname };
	}

	const pathname = urlPathname === prefix ? '/' : urlPathname.replace(`${prefix}/`, '/');

	return { isPrefixed: true, pathname };
}

/** @type {(pathname: string, routes: Record<string, Route>) => { id: number; params: Record<string, string>; routeKey: string }} */
function resolveRoute(pathname, routes) {
	if (routes[pathname]) {
		return { id: Number.NaN, params: {}, routeKey: pathname };
	}

	const pathSegments = pathname.split('/');

	for (const [routeKey] of Object.entries(routes)) {
		if (!routeKey.includes(':')) {
			continue;
		}

		const patternSegments = routeKey.split('/');

		if (patternSegments.length !== pathSegments.length) {
			continue;
		}

		/** @type {Record<string, string>} */
		const params = {};
		let isMatch = true;

		for (let index = 0; index < patternSegments.length; index++) {
			const patternSegment = patternSegments[index];

			if (patternSegment.startsWith(':')) {
				params[patternSegment.slice(1)] = decodeURIComponent(pathSegments[index]);
			} else if (patternSegment !== pathSegments[index]) {
				isMatch = false;
				break;
			}
		}

		if (isMatch) {
			const { id: rawId, ...restParams } = params;

			return { id: Number(rawId), params: restParams, routeKey };
		}
	}

	const { id, routeKey } = resolveRouteKey(pathname);

	return { id, params: {}, routeKey };
}

/** @type {(pathname: string) => { id: number; routeKey: string }} */
function resolveRouteKey(pathname) {
	const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');
	const isApi = pathname.startsWith('/api/');
	const [, rawRouteName = '', rawId, rawIdInApi] = pathname.split('/');
	const id = Number(isApi || isAdmin ? rawIdInApi : rawId);
	let routeName = rawRouteName;

	if (isApi) {
		routeName = `api/${rawId}`;
	} else if (isAdmin) {
		routeName = `admin/${rawId}`;
	}

	const routeKey = Number.isNaN(id) ? pathname : `/${routeName}/:id`;

	return { id, routeKey };
}

export { createStandardRouteDispatcher, resolvePathnamePrefix, resolveRoute, resolveRouteKey };
