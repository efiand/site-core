import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { closeDbPool, getPoolOptions } from '#core/server/lib/db.js';

const AUTH_ENV_NAMES = ['DB_ALLOW_PUBLIC_KEY_RETRIEVAL', 'DB_SERVER_PUBLIC_KEY', 'DB_SSL'];

/** @type {(values: Record<string, string | undefined>, body: () => void) => void} */
function withEnv(values, body) {
	const entries = Object.entries(values);
	const previous = entries.map(([name]) => process.env[name]);

	try {
		entries.forEach(([name, value]) => {
			if (value === undefined) {
				delete process.env[name];
			} else {
				process.env[name] = value;
			}
		});

		body();
	} finally {
		entries.forEach(([name], index) => {
			const value = previous[index];
			if (value === undefined) {
				delete process.env[name];
			} else {
				process.env[name] = value;
			}
		});
	}
}

/** @type {(values?: Record<string, string | undefined>) => Record<string, string | undefined>} */
function withoutAuthEnv(values = {}) {
	return Object.fromEntries([...AUTH_ENV_NAMES.map((name) => [name, undefined]), ...Object.entries(values)]);
}

describe('Сервер/db', () => {
	test('closeDbPool без prior use не бросает', async () => {
		await assert.doesNotReject(closeDbPool());
	});

	test('повторный closeDbPool безопасен', async () => {
		await closeDbPool();
		await assert.doesNotReject(closeDbPool());
	});

	test('без переменных аутентификации канал остаётся дефолтным mysql2', () => {
		withEnv(withoutAuthEnv(), () => {
			const options = getPoolOptions();

			assert.equal(Object.hasOwn(options, 'ssl'), false);
			assert.equal(Object.hasOwn(options, 'allowPublicKeyRetrieval'), false);
			assert.equal(Object.hasOwn(options, 'serverPublicKey'), false);
			// Ядровые ограничения не зависят от окружения: пул остаётся маленьким и ждущим.
			assert.equal(options.connectionLimit, 5);
			assert.equal(options.idleTimeout, 120000);
			assert.equal(options.maxIdle, 2);
			assert.equal(options.queueLimit, 0);
			assert.equal(options.waitForConnections, true);
		});
	});

	test('флаги аутентификации включаются только 1 и true', () => {
		// «DB_SSL=false» и «DB_ALLOW_PUBLIC_KEY_RETRIEVAL=0» в `.env` — обычный способ выключить
		// настройку, не удаляя строку. Сырая проверка правдивости строки включила бы TLS и
		// незащищённый запрос ключа ровно там, где издание от них отказалось.
		/** @type {[string, string, unknown][]} */
		const flags = [
			['DB_ALLOW_PUBLIC_KEY_RETRIEVAL', 'allowPublicKeyRetrieval', true],
			['DB_SSL', 'ssl', {}],
		];

		for (const [envName, optionName, expected] of flags) {
			for (const value of ['', '0', 'no', 'false', 'FALSE']) {
				withEnv(withoutAuthEnv({ [envName]: value }), () => {
					assert.equal(Object.hasOwn(getPoolOptions(), optionName), false, `${envName}=${value}`);
				});
			}

			for (const value of ['1', 'true']) {
				withEnv(withoutAuthEnv({ [envName]: value }), () => {
					// Значение проверяется вместе с наличием: `allowPublicKeyRetrieval: false` под
					// включённым флагом выглядел бы пробросом, но оставлял бы серверный отказ.
					assert.deepEqual(Reflect.get(getPoolOptions(), optionName), expected, `${envName}=${value}`);
				});
			}
		}
	});

	test('закреплённый ключ сервера доезжает как PEM', () => {
		const pem = '-----BEGIN PUBLIC KEY-----\nMIIB…\n-----END PUBLIC KEY-----';

		withEnv(withoutAuthEnv({ DB_SERVER_PUBLIC_KEY: pem }), () => {
			assert.equal(getPoolOptions().serverPublicKey, pem);
		});

		withEnv(withoutAuthEnv({ DB_SERVER_PUBLIC_KEY: '' }), () => {
			assert.equal(Object.hasOwn(getPoolOptions(), 'serverPublicKey'), false);
		});
	});
});
