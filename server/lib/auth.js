import { compare } from 'bcrypt-ts';
import { getCookies } from '#core/server/lib/cookies.js';
import { jwt } from '#core/server/lib/jwt.js';

/** @type {(req: RouteRequest) => boolean} */
function verifyAuthToken(req) {
	const { authToken } = getCookies(req);
	const { AUTH_SECRET } = process.env;

	if (!authToken || !AUTH_SECRET) {
		return false;
	}

	try {
		return Boolean(jwt.verify(authToken, AUTH_SECRET));
	} catch {
		return false;
	}
}

export { compare as comparePasswordHash, verifyAuthToken };
