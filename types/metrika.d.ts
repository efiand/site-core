type YandexMetrikaMode = 'basic' | 'full';

type YandexMetrikaInitOptions = {
	counterId?: number;
	delayMs?: number;
	mode?: YandexMetrikaMode;
};

type YandexMetrikaReloadOptions = {
	counterId?: number;
	delayMs?: number;
	mode?: YandexMetrikaMode;
};

type YandexMetrikaOptions = {
	counterId?: number;
	pathname?: string;
	requestPathname?: string;
};
