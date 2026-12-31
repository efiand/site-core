/// <reference path="../../types/index.d.ts" />

declare function getPageFromCache(url: string, useFragment?: boolean): PageCache | null;
declare function recordPagesCache(url: string, data: PageCache, useFragment?: boolean): void;
declare function resetPageCache(prefix?: string): void;

export { getPageFromCache, recordPagesCache, resetPageCache };
