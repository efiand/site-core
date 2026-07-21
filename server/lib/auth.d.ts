/// <reference path="../../types/index.d.ts" />

declare function comparePasswordHash(password: string, hash: string): Promise<boolean>;

declare function verifyAuthToken(req: RouteRequest): boolean;

export { comparePasswordHash, verifyAuthToken };
