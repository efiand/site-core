type YandexMetrikaInitOptions = {
	counterId?: number;
	delayMs?: number;
	mode?: YandexMetrikaMode;
};

type YandexMetrikaMode = 'basic' | 'full';

type YandexMetrikaOptions = {
	counterId?: number;
	pathname?: string;
	requestPathname?: string;
};

type YandexMetrikaReloadOptions = {
	counterId?: number;
	delayMs?: number;
	mode?: YandexMetrikaMode;
};
