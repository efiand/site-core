/// <reference path="../../types/index.d.ts" />

import * as mysql from 'mysql2/promise';
import { log } from '#core/common/lib/log.js';

/** @type {import('mysql2/promise').Pool | null} */
let pool = null;

async function closeDbPool() {
	if (!pool) {
		return;
	}

	const activePool = pool;
	pool = null;
	await activePool.end();
}

/** @type {(error: unknown) => string} */
function getDbError(error) {
	const { sqlMessage = '' } = /** @type {{ sqlMessage?: string }} */ (error || {});
	return sqlMessage;
}

/** @type {(query: string, payload: DbPlaceholder) => DbPlaceholder[]} */
function getPlaceholders(query, payload) {
	if (Array.isArray(payload)) {
		return payload;
	}

	const { length } = query.match(/\?/g) || [];
	return Array.from({ length }, () => payload);
}

/** @type {() => import('mysql2/promise').Pool} */
function getPool() {
	if (!pool) {
		pool = mysql.createPool(getPoolOptions());
	}

	return pool;
}

/**
 * Полный конфиг пула: ограничения ядра плюс параметры канала аутентификации из окружения.
 * `caching_sha2_password` при холодном кэше сервера требует либо TLS, либо разрешения забрать
 * RSA-ключ сервера, либо его закреплённого значения — без них соединение падает с
 * `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED` ещё до первого запроса. Ядро не выбирает за издание:
 * `DB_SSL` (`1`/`true` — TLS со стандартной проверкой сертификата), `DB_SERVER_PUBLIC_KEY`
 * (PEM закреплённого ключа) и `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` (ключ запрашивается незащищённым
 * каналом — годится только для локальной БД). Пустое значение оставляет поведение mysql2
 * по умолчанию. Окружение читается в момент вызова, а не при импорте модуля: пул создаётся
 * первым запросом, и издание успевает подготовить `.env`.
 * @type {() => Partial<import('mysql2/promise').PoolOptions>}
 */
function getPoolOptions() {
	const { DB_ALLOW_PUBLIC_KEY_RETRIEVAL, DB_HOST, DB_NAME, DB_PASSWORD, DB_SERVER_PUBLIC_KEY, DB_SSL, DB_USER } =
		process.env;

	/** @type {Partial<import('mysql2/promise').PoolOptions>} */
	const options = {
		...(isEnvFlagOn(DB_ALLOW_PUBLIC_KEY_RETRIEVAL) && { allowPublicKeyRetrieval: true }),
		...(DB_SERVER_PUBLIC_KEY && { serverPublicKey: DB_SERVER_PUBLIC_KEY }),
		...(isEnvFlagOn(DB_SSL) && { ssl: {} }),
		connectionLimit: 5,
		database: DB_NAME,
		host: DB_HOST,
		idleTimeout: 120000,
		maxIdle: 2,
		password: DB_PASSWORD,
		queueLimit: 0,
		user: DB_USER,
		waitForConnections: true,
	};

	return options;
}

/**
 * Значение флага окружения: включается только `1`/`true`; `0`, `false`, `no` и пустое — выключено.
 * @type {(value: string | undefined) => boolean}
 */
function isEnvFlagOn(value) {
	return value === '1' || value === 'true';
}

/** @type {(error: unknown, context: { query?: string, payload?: unknown }) => void} */
function logDbError(error, context = {}) {
	const err = /** @type {any} */ (error || {});
	log.error('❌ [DB ERROR]', {
		code: err.code,
		errno: err.errno,
		message: err.message,
		sql: err.sql,
		sqlMessage: err.sqlMessage,
		sqlState: err.sqlState,
		...context,
	});
}

/** @type {(query: string, payload?: DbPlaceholder) => Promise<any>} */
async function processDb(query, payload = []) {
	try {
		const [rows] = await getPool().execute(query, getPlaceholders(query, payload));
		return rows;
	} catch (error) {
		logDbError(error, { payload, query });
		throw error;
	}
}

export { closeDbPool, getDbError, getPoolOptions, processDb };
