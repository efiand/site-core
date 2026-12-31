/// <reference path="../../types/index.d.ts" />

/** @type {Record<string, PageCache>} */
let cache = {};

/** @type {Record<string, PageCache>} */
let fragmentCache = {};

/** @type {(url: string, useFragment?: boolean) => PageCache | null} */
function getPageFromCache(url, useFragment = false) {
	return (useFragment ? fragmentCache : cache)[url] || null;
}

/** @type {(url: string, data: PageCache, useFragment?: boolean) => void} */
function recordPagesCache(url, data, useFragment = false) {
	(useFragment ? fragmentCache : cache)[url] = data;
}

/** @type {(prefix?: string) => void} */
function resetPageCache(prefix) {
	if (prefix) {
		for (const key of Object.keys(cache)) {
			if (key.startsWith(prefix)) {
				delete cache[key];
			}
		}

		for (const key of Object.keys(fragmentCache)) {
			if (key.startsWith(prefix)) {
				delete fragmentCache[key];
			}
		}

		return;
	}

	cache = {};
	fragmentCache = {};
}

export { getPageFromCache, recordPagesCache, resetPageCache };
