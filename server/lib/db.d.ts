/// <reference path="../../types/index.d.ts" />

declare function closeDbPool(): Promise<void>;

declare function getDbError(error: unknown): string;

declare function getPoolOptions(): Partial<import('mysql2/promise').PoolOptions>;

declare function processDb<T = unknown>(query: string, payload?: DbPlaceholder): Promise<T>;

export { closeDbPool, getDbError, getPoolOptions, processDb };
