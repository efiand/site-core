/** Контракт `installVirtualClock`: двигает очередь, читает её и возвращает цели нативные методы. */
type VirtualClock = {
	/** Исполняет колбэки, чей срок наступил в пределах `clockMs + delayMs`; `clockMs` сдвигается на `delayMs`. */
	advance: (delayMs: number) => void;
	/** Задержки ожидающих таймеров в исходном виде (то, что передал постановщик), в порядке постановки. */
	readPendingDelays: () => number[];
	/** Возвращает цели её нативные `setTimeout` / `clearTimeout`. */
	restore: () => void;
};

/**
 * Объект, чьи `setTimeout` / `clearTimeout` подменяются очередью.
 * Методический синтаксис (а не свойство-функция): иначе аргументы проверяются
 * строго контравариантно, и окно `happy-dom` с его `clearTimeout(id?: number)`
 * не подходит под тип цели.
 */
type VirtualClockTarget = {
	clearTimeout(id?: number | string): void;
	setTimeout(handler: (...args: unknown[]) => void, timeout?: number, ...args: unknown[]): number;
};

/**
 * Одна запись очереди `installVirtualClock`: `delayMs` — заявленная задержка для
 * `readPendingDelays`, `dueMs` — абсолютный срок на виртуальных часах.
 */
type VirtualTimer = {
	args: unknown[];
	callback: (...args: unknown[]) => void;
	delayMs: number;
	dueMs: number;
	id: number;
};
