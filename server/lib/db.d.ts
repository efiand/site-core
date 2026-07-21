/// <reference path="../../types/index.d.ts" />

declare function closeDbPool(): Promise<void>;

declare function getDbError(error: unknown): string;

declare function processDb<T = unknown>(query: string, payload?: DbPlaceholder): Promise<T>;

export { closeDbPool, getDbError, processDb };
