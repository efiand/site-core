type SiteConfigPatch = Partial<
	Omit<SiteConfigState, 'baseUrl' | 'buildPages' | 'host' | 'isDev' | 'port' | 'publicPages' | 'routes' | 'staticPages'>
> & {
	publicPages?: Iterable<string>;
	routes?: Record<string, Route>;
};

type SiteConfigState = {
	author: string;
	baseHost: string;
	baseUrl: string;
	buildPages: Set<string>;
	cookieConsent: CookieConsentConfig;
	editorContentCssDev?: string;
	editorContentCssProd?: string;
	email: string;
	hasDb: boolean;
	host: string;
	isDev: boolean;
	port: number;
	prebuildPublicPages: boolean;
	privacyRevisionDate: SiteDatetimeInput;
	projectDescription: string;
	projectTitle: string;
	pubDate: string;
	publicPages: Set<string>;
	routes: Record<string, Route> | null;
	staticPages: Set<string>;
	version: SiteConfigVersion;
	yandexDiskAppName?: string;
	yandexMetrikaId: number;
};

type SiteConfigVersion = {
	CSS: number;
	JS: number;
};
