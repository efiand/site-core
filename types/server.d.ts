type AdminAuthError = 'login' | 'password';

type AdminAuthResult = { authToken: string } | { error: AdminAuthError };

type AppDispatch = (req?: import('node:http').IncomingMessage, res?: RouteResponse) => void | Promise<void>;

type CookieBody = {
	domain?: string;
	expires?: Date;
	httpOnly?: boolean;
	maxAge?: string | number;
	name: string;
	path?: string;
	sameSite?: 'Lax' | 'None' | 'Strict';
	secure?: boolean;
	value: string;
};

type CreateAppOptions = {
	isQuiet?: boolean;
	middleware?: ServerMiddleware;
	port?: number;
};

type CreateDevMiddlewareOptions = {
	onStaticRequest?: (context: DevStaticRequestContext) => Promise<boolean>;
};

type CreateHostAppOptions = {
	hasPagesCache?: boolean;
	isJwtAuth?: boolean;
	isPictureProxy?: boolean;
	renderErrorPage: (statusCode: number, message: string) => string;
	renderPage: (page: LayoutData) => Promise<string>;
};

type CreateHostAppResult = {
	closeApp: (server?: import('node:http').Server) => Promise<void>;
	createApp: (options?: CreateAppOptions) => import('node:http').Server;
	getAppHost: (server?: import('node:http').Server) => string;
	waitForApp: (server: import('node:http').Server) => Promise<void>;
};

type CreateHttpServerOptions = {
	dispatch?: ServerMiddleware;
	isQuiet?: boolean;
	middleware?: ServerMiddleware;
	port?: number;
	renderErrorPage: (statusCode: number, message: string) => string;
	renderPage: (page: LayoutData) => Promise<string>;
};

type CreatePictureProxyHandlerOptions = {
	pathnameSegment?: string;
};

type CreateStandardRouteDispatcherOptions = {
	getAuthRedirect?: (pathname: string) => string;
	hasPagesCache?: boolean;
	isJwtAuth?: boolean;
	isQuiet?: boolean;
	renderErrorPage: (statusCode: number, message: string) => string;
	renderPage: (page: LayoutData) => Promise<string>;
	requireAuthForPath?: (pathname: string) => boolean;
	resolveRequest?: ResolveRequest;
};

type DbPlaceholder = DbPlaceholder[] | null | number | string;

type DevStaticRequestContext = {
	ext: string;
	next?: ServerMiddleware;
	pathname: string;
	req: import('node:http').IncomingMessage;
	res: RouteResponse;
};

type ReqBody = Record<string, unknown>;

type ResolveRequest = (url: URL) => ResolvedRequest;

type ResolvedRequest = {
	context?: Record<string, unknown>;
	pathname: string;
};

type Route = Record<string, RouteMethod>;

type RouteData = {
	contentType?: string;
	page?: LayoutData;
	redirect?: string;
	statusCode?: number;
	template?: string;
};

type RouteMethod = (params: RouteParams) => Promise<RouteData>;

interface RouteParams {
	body?: ReqBody;
	id: number;
	isAuthorized?: boolean;
	[paramName: string]: unknown;
	req: RouteRequest;
	res: RouteResponse;
}

type RouteRequest = import('node:http').IncomingMessage;

type RouteResponse = import('node:http').ServerResponse<import('node:http').IncomingMessage> & {
	req: import('node:http').IncomingMessage;
};

type ServerMiddleware = (
	req: import('node:http').IncomingMessage,
	res: RouteResponse,
	next?: ServerMiddleware,
) => Promise<void>;
