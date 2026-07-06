/// <reference path="../../types/index.d.ts" />

declare const YANDEX_METRIKA_MODE_BASIC: YandexMetrikaMode;
declare const YANDEX_METRIKA_MODE_FULL: YandexMetrikaMode;

declare function downgradeMetrikaToBasic(counterId?: number): void;

declare function initYandexMetrika(options?: YandexMetrikaInitOptions): void;

declare function trackPageView(url: string, title: string, counterId?: number): void;

declare function upgradeMetrikaToFull(counterId?: number): void;

export {
	YANDEX_METRIKA_MODE_BASIC,
	YANDEX_METRIKA_MODE_FULL,
	downgradeMetrikaToBasic,
	initYandexMetrika,
	trackPageView,
	upgradeMetrikaToFull,
};
