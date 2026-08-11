import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { closeDbPool } from '#core/server/lib/db.js';

describe('Сервер/db', () => {
	test('closeDbPool без prior use не бросает', async () => {
		await assert.doesNotReject(closeDbPool());
	});

	test('повторный closeDbPool безопасен', async () => {
		await closeDbPool();
		await assert.doesNotReject(closeDbPool());
	});
});
