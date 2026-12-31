namespace NodeJS {
	interface ProcessEnv {
		APP_ROOT?: string;
		AUTH_HASH?: string;
		AUTH_LOGIN?: string;
		AUTH_PASSWORD?: string;
		AUTH_SECRET?: string;
		DB_ALLOW_PUBLIC_KEY_RETRIEVAL?: string;
		DB_HOST?: string;
		DB_NAME?: string;
		DB_PASSWORD?: string;
		DB_SERVER_PUBLIC_KEY?: string;
		DB_SSL?: string;
		DB_USER?: string;
		DEV?: string;
		DEV_PORT?: string;
		PORT?: string;
		PREVIEW?: string;
		PROJECT_ROOT?: string;
		YADISK_TOKEN?: string;
	}
}

interface Window {
	/** Dev-режим (inline-скрипт в SSR или process.env.DEV на сервере) */
	DEV?: boolean | number | string;

	PetiteVue?: {
		createApp: (data: object) => { mount: (element: Element) => void };
	};

	/** Очередь SPA hit-ов до загрузки tag.js */
	__metrikaHitsQueue?: {
		title?: string;
		url: string;
	}[];

	/** Отложенный init Metrika */
	__metrikaInitTimeoutId?: number;

	/** Metrika инициализирована на странице */
	__metrikaInitialized?: boolean;

	/** Текущий режим Metrika (basic | full) */
	__metrikaMode?: YandexMetrikaMode;

	/** pageshow для bfcache — один раз на initCookieConsent */
	__siteCoreCookieConsentPageshowBound?: boolean;

	/** ResizeObserver reserve-height cookie-баннера */
	__siteCoreCookieConsentReserveObserver?: ResizeObserver;

	/** Fallback resize для reserve-height cookie-баннера */
	__siteCoreCookieConsentReserveResizeHandler?: () => void;

	/** Отложенный показ cookie-баннера (inline-скрипт и client) */
	__siteCoreCookieConsentRevealTimeout?: number;

	tinymce?: {
		init: (options: import('tinymce').RawEditorOptions) => void;
	};

	/** Yandex.Metrika stub до загрузки tag.js */
	ym?: ((...args: unknown[]) => void) & {
		a?: unknown[][];
		l?: number;
	};
}
