type AdminCssLinkOptions = {
	adminPathnamePrefix?: string;
	isDev: boolean;
	pathname: string;
	version: { CSS: number; JS: number };
};

type ClientEntryScriptOptions = {
	adminPathnamePrefix?: string;
	pathname?: string;
};

type CreateRenderInlinePageAssetsOptions = {
	cssEntry?: string;
	cwd?: string;
	jsEntry?: string;
};

type CreateRenderPageOptions = {
	adminPathnamePrefix?: string;
	/** Суффикс `<title>` и `og:title` (например, «(режим рукописи)»); по умолчанию пустой — не добавляется. */
	documentTitleSuffix?: string;
	faviconPrefix?: string;
	fonts?: Iterable<string>;
	getHtmlPrefix?: (data: LayoutData) => string;
	getPageAssetsOptions?: (data: LayoutData) => PageAssetsOptions;
	getUrlMeta?: (pathname: string, baseUrl: string, data: LayoutData) => string;
	headExtras?: string;
	htmlLang?: string;
	htmlPrefix?: string;
	/** Путь og-изображения сайта — `/images/og.webp` (1200×630); хост должен содержать файл; постранично — `renderPage({ ogImage })`. */
	ogImage?: string;
	ogImageHeight?: number;
	ogImageWidth?: number;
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
	documentTitle?: string;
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
	adminPathnamePrefix?: string;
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
