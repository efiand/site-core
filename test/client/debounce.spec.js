import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { debounce } from '#core/client/lib/debounce.js';

describe('Клиент/debounce', () => {
	test('debounce откладывает вызов callback', async () => {
		/** @type {number} */
		let callCount = 0;
		const debounced = debounce(() => {
			callCount += 1;
		}, 20);

		debounced();
		debounced();
		assert.equal(callCount, 0);

		await new Promise((resolve) => setTimeout(resolve, 40));
		assert.equal(callCount, 1);
	});
});
