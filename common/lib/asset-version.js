import { SITE_CORE_VERSION } from '#core/common/generated/site-core-version.js';

/** @type {(hostAssetVersion: number) => string} */
function buildAssetQuery(hostAssetVersion) {
	return `?v=${hostAssetVersion}&core=${SITE_CORE_VERSION}`;
}

export { SITE_CORE_VERSION, buildAssetQuery };
