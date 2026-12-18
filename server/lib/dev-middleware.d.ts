/// <reference path="../../types/index.d.ts" />

declare function createDevMiddleware(options?: CreateDevMiddlewareOptions): ServerMiddleware;

declare function getStaticRoot(pathname: string, isDev?: boolean): string;

declare function resolveStaticPath(pathname: string, cwd?: string, isDev?: boolean): string;

declare function sendReload(res: RouteResponse): void;

export { createDevMiddleware, getStaticRoot, resolveStaticPath, sendReload };
