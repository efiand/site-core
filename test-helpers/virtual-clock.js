/// <reference path="../types/index.d.ts" />

const MAX_VIRTUAL_TIMER_CALLS = 1000;

/**
 * Виртуальные часы цели: её `setTimeout` / `clearTimeout` подменяются очередью,
 * которую вызывающий двигает сам.
 *
 * Настенное ожидание сравнивает два таймера, поставленных в одном тике, — пауза
 * сборщика мусора или вытеснение процесса между постановками меняет их сроки
 * местами, и проверка «ещё не отработало» краснеет под загрузкой набора. Здесь
 * порядок задаёт тот, кто читает очередь: `advance(delayMs)` исполняет колбэки,
 * чей срок наступил, а `readPendingDelays()` отдаёт задержки ожидающих — контракт
 * «поставлено на `delayMs`» виден без ожидания.
 *
 * Колбэк исполняется синхронно внутри `advance`, поэтому микрозадачи (`await`
 * внутри колбэка, `Promise` загрузчика скрипта) остаются на настоящем тике
 * очереди — их спека дожидается обычным `await`.
 *
 * @type {(target: VirtualClockTarget) => VirtualClock} */
function installVirtualClock(target) {
	const nativeClearTimeout = target.clearTimeout;
	const nativeSetTimeout = target.setTimeout;
	/** @type {VirtualTimer[]} */
	const queue = [];
	let clockMs = 0;
	let nextId = 1;

	/** @type {(deadlineMs: number) => number} */
	function findDueIndex(deadlineMs) {
		let chosenIndex = -1;

		for (const [index, timer] of queue.entries()) {
			if (timer.dueMs > deadlineMs) {
				continue;
			}

			const chosen = queue[chosenIndex];

			if (!chosen || timer.dueMs < chosen.dueMs || (timer.dueMs === chosen.dueMs && timer.id < chosen.id)) {
				chosenIndex = index;
			}
		}

		return chosenIndex;
	}

	/** @type {(deadlineMs: number) => void} */
	function runDue(deadlineMs) {
		let calls = 0;

		for (;;) {
			const dueIndex = findDueIndex(deadlineMs);

			if (dueIndex === -1) {
				return;
			}

			const [timer] = queue.splice(dueIndex, 1);
			clockMs = timer.dueMs;
			calls += 1;

			// Самоподдерживающаяся очередь (колбэк ставит себя же) иначе вешает спеку.
			if (calls > MAX_VIRTUAL_TIMER_CALLS) {
				throw new Error(
					`Виртуальные часы: в одном шаге исполнено больше ${MAX_VIRTUAL_TIMER_CALLS} колбэков — очередь ставит саму себя`,
				);
			}

			timer.callback(...timer.args);
		}
	}

	/** @type {(id?: number | string) => void} */
	function mockClearTimeout(id) {
		const index = queue.findIndex((timer) => timer.id === id);

		if (index !== -1) {
			queue.splice(index, 1);
		}
	}

	/** @type {(callback: (...args: unknown[]) => void, delayMs?: number, ...args: unknown[]) => number} */
	function mockSetTimeout(callback, delayMs = 0, ...args) {
		const id = nextId;
		nextId += 1;

		queue.push({ args, callback, delayMs, dueMs: clockMs + Math.max(0, delayMs), id });

		return id;
	}

	/** @type {(delayMs: number) => void} */
	function advance(delayMs) {
		const deadlineMs = clockMs + delayMs;

		runDue(deadlineMs);
		clockMs = deadlineMs;
	}

	/** @type {() => number[]} */
	function readPendingDelays() {
		return queue.map((timer) => timer.delayMs);
	}

	/** @type {() => void} */
	function restore() {
		target.clearTimeout = nativeClearTimeout;
		target.setTimeout = nativeSetTimeout;
	}

	target.clearTimeout = mockClearTimeout;
	target.setTimeout = mockSetTimeout;

	return { advance, readPendingDelays, restore };
}

export { installVirtualClock };
