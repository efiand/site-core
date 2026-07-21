import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { verifyAuthToken } from '#core/server/lib/auth.js';
import { jwt } from '#core/server/lib/jwt.js';

describe('Сервер/Auth', () => {
	const previousSecret = process.env.AUTH_SECRET;

	beforeEach(() => {
		process.env.AUTH_SECRET = 'test-secret';
	});

	afterEach(() => {
		process.env.AUTH_SECRET = previousSecret;
	});

	test('verifyAuthToken true для валидного JWT', () => {
		const secret = process.env.AUTH_SECRET ?? '';
		const token = jwt.sign({ sub: 'admin' }, secret, { expiresIn: '1h' });
		const req = /** @type {RouteRequest} */ ({
			headers: { cookie: `authToken=${token}` },
		});

		assert.equal(verifyAuthToken(req), true);
	});

	test('verifyAuthToken false без cookie', () => {
		const req = /** @type {RouteRequest} */ ({ headers: {} });

		assert.equal(verifyAuthToken(req), false);
	});

	test('verifyAuthToken false без AUTH_SECRET', () => {
		delete process.env.AUTH_SECRET;
		const token = jwt.sign({ sub: 'admin' }, 'test-secret', { expiresIn: '1h' });
		const req = /** @type {RouteRequest} */ ({
			headers: { cookie: `authToken=${token}` },
		});

		assert.equal(verifyAuthToken(req), false);
	});

	test('verifyAuthToken false для просроченного JWT', () => {
		const secret = process.env.AUTH_SECRET ?? '';
		const token = jwt.sign({ sub: 'admin' }, secret, { expiresIn: -1 });
		const req = /** @type {RouteRequest} */ ({
			headers: { cookie: `authToken=${token}` },
		});

		assert.equal(verifyAuthToken(req), false);
	});
});
