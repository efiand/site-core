type ClientEntryScriptOptions = {
	pathname?: string;
};

type CreateRenderInlinePageAssetsOptions = {
	cssEntry?: string;
	cwd?: string;
	jsEntry?: string;
};

type CreateRenderPageOptions = {
	defaultOgImage?: string;
	defaultOgImageHeight?: number;
	defaultOgImageWidth?: number;
	faviconPrefix?: string;
	fonts?: Iterable<string>;
	getHtmlPrefix?: (data: LayoutData) => string;
	getPageAssetsOptions?: (data: LayoutData) => PageAssetsOptions;
	getUrlMeta?: (pathname: string, baseUrl: string, data: LayoutData) => string;
	headExtras?: string;
	htmlLang?: string;
	htmlPrefix?: string;
	/** Контент страницы внутри `<body>`; **без** `<body>`, Metrika и `<html>`. */
	renderLayout: (data: LayoutData) => string;
	renderPageAssetsFn?: RenderPageAssetsFn;
	resolveRenderLayout?: (pathname: string, data: LayoutData) => (data: LayoutData) => string;
	shouldRenderCookieConsent?: (pathname: string) => boolean;
};

type FaviconLinksOptions = {
	faviconPrefix?: string;
};

type InlineBundleOptions = {
	cwd?: string;
};

interface LayoutData {
	articleSeries?: ArticleSeriesItem[];
	articleWork?: ArticleWorkMeta;
	author?: string;
	description?: string;
	faviconPrefix?: string;
	headTemplate?: string;
	heading?: string;
	isAuthorized?: boolean;
	isDev?: boolean;
	ogImage?: string;
	ogImageHeight?: string | number;
	ogImageWidth?: string | number;
	ogPathname?: string;
	ogType?: string;
	pageTemplate?: string;
	pathname?: string;
	publishedTime?: string;
	title?: string;
	webAppTitle?: string;
}

type PageAssetsOptions = {
	cssEntry?: string;
	devCssPath?: string;
	importMap?: { imports: Record<string, string> };
	pathname?: string;
};

type RenderPageAssetsFn = (options?: PageAssetsOptions) => Promise<string> | string;

type RenderPageBodyFn = (
	layoutData: LayoutData,
	pathname: string,
	renderLayout: (data: LayoutData) => string,
	resolveRenderLayout?: (pathname: string, layoutData: LayoutData) => (data: LayoutData) => string,
	shouldRenderCookieConsent?: (pathname: string) => boolean,
) => string;
