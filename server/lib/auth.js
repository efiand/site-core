/// <reference path="./auth.d.ts" />
/// <reference path="../../types/index.d.ts" />

import { compare } from 'bcrypt-ts';
import { getCookies } from '#core/server/lib/cookies.js';
import { jwt } from '#core/server/lib/jwt.js';

const AUTH_TOKEN_MAX_AGE = 86_400;

/** @type {(login: string, password: string) => Promise<AdminAuthResult>} */
async function authenticateAdmin(login, password) {
	const { AUTH_HASH, AUTH_LOGIN, AUTH_SECRET } = getAuthEnv();

	if (login !== AUTH_LOGIN) {
		return { error: 'login' };
	}

	if (!(await compare(password, AUTH_HASH))) {
		return { error: 'password' };
	}

	return {
		authToken: jwt.sign({ authedUser: AUTH_LOGIN }, AUTH_SECRET, { expiresIn: '24h' }),
	};
}

/** @type {() => { AUTH_HASH: string; AUTH_LOGIN: string; AUTH_SECRET: string }} */
function getAuthEnv() {
	const { AUTH_HASH = '', AUTH_LOGIN = '', AUTH_SECRET = '' } = process.env;

	return { AUTH_HASH, AUTH_LOGIN, AUTH_SECRET };
}

/** @type {(req: RouteRequest) => boolean} */
function verifyAuthToken(req) {
	const { authToken } = getCookies(req);
	const { AUTH_SECRET = '' } = process.env;

	if (!authToken || !AUTH_SECRET) {
		return false;
	}

	try {
		return Boolean(jwt.verify(authToken, AUTH_SECRET));
	} catch {
		return false;
	}
}

export { AUTH_TOKEN_MAX_AGE, authenticateAdmin, compare as comparePasswordHash, verifyAuthToken };
