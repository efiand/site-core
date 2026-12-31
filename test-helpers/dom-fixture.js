/// <reference path="../types/index.d.ts" />

import { Window } from 'happy-dom';

/**
 * Глобальные имена, которые фикстура копирует с окна: клиентские компоненты
 * обращаются к части из них напрямую (`new MouseEvent(…)`), а не через `window.`.
 *
 * @type {(keyof typeof globalThis)[]} */
const DOM_GLOBAL_KEYS = [
	'document',
	'HTMLElement',
	'history',
	'location',
	'MouseEvent',
	'PointerEvent',
	'TouchEvent',
	'window',
];

/** @type {Record<string, unknown>} */
let previousGlobals = {};

/** @type {Window | undefined} */
let windowInstance;

/**
 * Окно `happy-dom` с присвоенными глобальными DOM-именами и телом страницы.
 *
 * Тип возвращается из `lib.dom`, а не из `happy-dom`: классы библиотеки
 * структурно отстают от браузерных (`Document`, `Window`), а проверяемым спекам
 * нужен именно браузерный контракт — расхождение покрывается здесь, в одном месте.
 *
 * @type {(options?: DomFixtureOptions) => Window & typeof globalThis} */
function setupDomFixture(options = {}) {
	if (windowInstance) {
		windowInstance.close();
	}

	windowInstance = new Window({
		height: options.height ?? 768,
		settings: options.settings,
		url: options.url ?? 'http://localhost/',
		width: options.width ?? 1024,
	});

	const domWindow = /** @type {Window & typeof globalThis} */ (/** @type {unknown} */ (windowInstance));
	const globals = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (globalThis));

	/** @type {Record<string, unknown>} */
	const snapshot = {};
	for (const key of DOM_GLOBAL_KEYS) {
		snapshot[key] = globals[key];
	}

	previousGlobals = snapshot;

	globalThis.window = domWindow;
	globalThis.document = domWindow.document;
	globalThis.HTMLElement = domWindow.HTMLElement;
	globalThis.MouseEvent = domWindow.MouseEvent;
	globalThis.TouchEvent = domWindow.TouchEvent;
	globalThis.PointerEvent = domWindow.PointerEvent;
	globalThis.history = domWindow.history;
	globalThis.location = domWindow.location;

	domWindow.document.body.innerHTML = options.html ?? '';

	return domWindow;
}

/**
 * Возвращает глобали в состояние до фикстуры: в Node их не было — удаляем,
 * иначе следующий тест увидит закрытое окно предыдущего.
 *
 * @type {() => void} */
function teardownDomFixture() {
	if (windowInstance) {
		windowInstance.close();
		windowInstance = undefined;
	}

	const globals = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (globalThis));

	for (const key of DOM_GLOBAL_KEYS) {
		const previous = previousGlobals[key];

		if (previous === undefined) {
			delete globals[key];
		} else {
			globals[key] = previous;
		}
	}

	previousGlobals = {};
}

export { setupDomFixture, teardownDomFixture };
