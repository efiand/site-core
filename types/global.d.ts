interface Window {
	/** Dev-режим (inline-скрипт в SSR или process.env.DEV на сервере) */
	DEV?: boolean | number | string;

	/** Отложенный init Metrika */
	__metrikaInitTimeoutId?: number;

	/** Metrika инициализирована на странице */
	__metrikaInitialized?: boolean;

	/** Текущий режим Metrika (basic | full) */
	__metrikaMode?: YandexMetrikaMode;

	/** Очередь SPA hit-ов до загрузки tag.js */
	__metrikaHitsQueue?: {
		title?: string;
		url: string;
	}[];

	/** pageshow для bfcache — один раз на initCookieConsent */
	__siteCoreCookieConsentPageshowBound?: boolean;

	/** Отложенный показ cookie-баннера (inline-скрипт и client) */
	__siteCoreCookieConsentRevealTimeout?: number;

	/** Yandex.Metrika stub до загрузки tag.js */
	ym?: ((...args: unknown[]) => void) & {
		a?: unknown[][];
		l?: number;
	};
}

namespace NodeJS {
	interface ProcessEnv {
		APP_ROOT?: string;
		AUTH_HASH?: string;
		AUTH_LOGIN?: string;
		AUTH_PASSWORD?: string;
		AUTH_SECRET?: string;
		DB_HOST?: string;
		DB_NAME?: string;
		DB_PASSWORD?: string;
		DB_USER?: string;
		DEV?: string;
		DEV_PORT?: string;
		PORT?: string;
		PREVIEW?: string;
		PROJECT_ROOT?: string;
		YADISK_TOKEN?: string;
	}
}
