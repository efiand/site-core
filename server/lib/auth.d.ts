/// <reference path="../../types/index.d.ts" />

declare const AUTH_TOKEN_MAX_AGE: 86400;

declare function authenticateAdmin(login: string, password: string): Promise<AdminAuthResult>;

declare function comparePasswordHash(password: string, hash: string): Promise<boolean>;

declare function verifyAuthToken(req: RouteRequest): boolean;

export { AUTH_TOKEN_MAX_AGE, authenticateAdmin, comparePasswordHash, verifyAuthToken };
