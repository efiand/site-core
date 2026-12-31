/// <reference path="../../types/index.d.ts" />

import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { hash } from 'bcrypt-ts';
import { authenticateAdmin, verifyAuthToken } from '#core/server/lib/auth.js';
import { jwt } from '#core/server/lib/jwt.js';

describe('Сервер/Auth', () => {
	const previousEnv = {
		AUTH_HASH: process.env.AUTH_HASH,
		AUTH_LOGIN: process.env.AUTH_LOGIN,
		AUTH_SECRET: process.env.AUTH_SECRET,
	};

	beforeEach(() => {
		process.env.AUTH_LOGIN = 'admin';
		process.env.AUTH_SECRET = 'test-secret';
	});

	afterEach(() => {
		process.env.AUTH_HASH = previousEnv.AUTH_HASH;
		process.env.AUTH_LOGIN = previousEnv.AUTH_LOGIN;
		process.env.AUTH_SECRET = previousEnv.AUTH_SECRET;
	});

	test('authenticateAdmin возвращает authToken для верных credentials', async () => {
		process.env.AUTH_HASH = await hash('secret-pass', 4);

		const result = await authenticateAdmin('admin', 'secret-pass');

		assert.ok('authToken' in result);
		assert.equal(
			/** @type {{ authedUser: string }} */ (jwt.verify(result.authToken, process.env.AUTH_SECRET ?? '')).authedUser,
			'admin',
		);
	});

	test('authenticateAdmin возвращает login для неверного логина', async () => {
		process.env.AUTH_HASH = await hash('secret-pass', 4);

		const result = await authenticateAdmin('wrong', 'secret-pass');

		assert.deepStrictEqual(result, { error: 'login' });
	});

	test('authenticateAdmin возвращает password для неверного пароля', async () => {
		process.env.AUTH_HASH = await hash('secret-pass', 4);

		const result = await authenticateAdmin('admin', 'wrong-pass');

		assert.deepStrictEqual(result, { error: 'password' });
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
