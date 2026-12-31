/// <reference path="../../types/index.d.ts" />

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { installVirtualClock } from '#core/test-helpers/virtual-clock.js';

/**
 * Цель часов — объект с нативными `setTimeout` / `clearTimeout`: в спеках это окно
 * фикстуры, здесь — подделка, чтобы засвидетельствовать и возврат к нативным методам.
 *
 * @type {() => { nativeCalls: string[], target: VirtualClockTarget }} */
function createClockTarget() {
	/** @type {string[]} */
	const nativeCalls = [];
	const target = {
		clearTimeout: (/** @type {unknown} */ id) => {
			nativeCalls.push(`clear:${String(id)}`);
		},
		setTimeout: () => {
			nativeCalls.push('set');
			return 0;
		},
	};

	return { nativeCalls, target };
}

describe('Тест-хелперы/virtual-clock', () => {
	test('advance исполняет колбэк на сроке, а не раньше', () => {
		const { target } = createClockTarget();
		const clock = installVirtualClock(target);
		/** @type {string[]} */
		const fired = [];

		target.setTimeout(() => fired.push('поздно'), 50);

		clock.advance(49);
		assert.deepEqual(fired, [], 'на 49 мс колбэк ещё не созрел');

		clock.advance(1);
		assert.deepEqual(fired, ['поздно']);
	});

	test('порядок задаёт срок, а не постановка', () => {
		const { target } = createClockTarget();
		const clock = installVirtualClock(target);
		/** @type {string[]} */
		const fired = [];

		target.setTimeout(() => fired.push('второй'), 10);
		target.setTimeout(() => fired.push('первый'), 5);
		clock.advance(10);

		assert.deepEqual(fired, ['первый', 'второй']);
	});

	test('равные сроки сохраняют порядок постановки', () => {
		const { target } = createClockTarget();
		const clock = installVirtualClock(target);
		/** @type {string[]} */
		const fired = [];

		target.setTimeout(() => fired.push('первый'), 10);
		target.setTimeout(() => fired.push('второй'), 10);
		clock.advance(10);

		assert.deepEqual(fired, ['первый', 'второй']);
	});

	test('отрицательная задержка ставится на текущий момент часов', () => {
		const { target } = createClockTarget();
		const clock = installVirtualClock(target);
		/** @type {string[]} */
		const fired = [];

		clock.advance(30);
		target.setTimeout(() => fired.push('сейчас'), -5);
		clock.advance(0);

		assert.deepEqual(fired, ['сейчас']);
	});

	test('идентификатор таймера правдив для проверки `if (id)`', () => {
		const { target } = createClockTarget();
		installVirtualClock(target);
		/** @type {string[]} */
		const fired = [];

		const firstId = target.setTimeout(() => fired.push('первый'), 10);
		const secondId = target.setTimeout(() => fired.push('второй'), 20);

		// Потребитель (`initYandexMetrika`) считает ноль «таймера нет»: ноль снял бы отмену.
		assert.equal(typeof firstId, 'number');
		assert.ok(firstId);
		assert.notEqual(firstId, secondId);
	});

	test('clearTimeout снимает колбэк из очереди', () => {
		const { target } = createClockTarget();
		const clock = installVirtualClock(target);
		/** @type {string[]} */
		const fired = [];

		const id = target.setTimeout(() => fired.push('нет'), 10);
		target.clearTimeout(id);
		clock.advance(100);

		assert.deepEqual(fired, []);
		assert.deepEqual(clock.readPendingDelays(), []);
	});

	test('readPendingDelays отдаёт задержки ожидающих в порядке постановки', () => {
		const { target } = createClockTarget();
		const clock = installVirtualClock(target);
		/** @type {string[]} */
		const fired = [];

		target.setTimeout(() => fired.push('дальний'), 50);
		target.setTimeout(() => fired.push('ближний'), 0);

		assert.deepEqual(clock.readPendingDelays(), [50, 0]);
	});

	test('таймер из колбэка отрабатывает в том же шаге, если успевает', () => {
		const { target } = createClockTarget();
		const clock = installVirtualClock(target);
		/** @type {string[]} */
		const fired = [];

		target.setTimeout(() => {
			fired.push('первый');
			target.setTimeout(() => fired.push('второй'), 0);
		}, 10);
		clock.advance(10);

		assert.deepEqual(fired, ['первый', 'второй']);
	});

	test('шаг не дожидается таймеров за своим краем', () => {
		const { target } = createClockTarget();
		const clock = installVirtualClock(target);
		/** @type {string[]} */
		const fired = [];

		target.setTimeout(() => {
			fired.push('первый');
			target.setTimeout(() => fired.push('дальний'), 40);
		}, 10);
		clock.advance(10);

		assert.deepEqual(fired, ['первый']);

		clock.advance(40);
		assert.deepEqual(fired, ['первый', 'дальний']);
	});

	test('restore возвращает нативные методы цели', () => {
		const { nativeCalls, target } = createClockTarget();
		const clock = installVirtualClock(target);

		clock.restore();
		target.setTimeout(() => nativeCalls.push('лишний'), 10);
		target.clearTimeout(1);

		assert.deepEqual(nativeCalls, ['set', 'clear:1']);
	});

	test('очередь, которая ставит саму себя, останавливается ошибкой', () => {
		const { target } = createClockTarget();
		const clock = installVirtualClock(target);
		/** @type {() => void} */
		const reschedule = () => {
			target.setTimeout(reschedule, 0);
		};

		target.setTimeout(reschedule, 0);

		assert.throws(() => clock.advance(0), /очередь ставит саму себя/u);
	});
});
