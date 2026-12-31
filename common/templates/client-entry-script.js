/// <reference path="../../types/index.d.ts" />

import { buildAssetQuery } from '#core/common/lib/asset-version.js';
import { getSiteConfig } from '#core/common/lib/site-config.js';

/** @type {(pathname: string, adminPathnamePrefix?: string) => string} */
function buildClientEntryScriptUrl(pathname, adminPathnamePrefix = '') {
	const { isDev, version } = getSiteConfig();
	const entry = resolveJsEntry(pathname, adminPathnamePrefix);

	if (isDev) {
		return `/client/entries/${entry}.js`;
	}

	return `/bundles/${entry}.js${buildAssetQuery(version.JS)}`;
}

/** @type {(options?: ClientEntryScriptOptions) => string} */
function renderClientEntryScript({ adminPathnamePrefix = '', pathname = '' } = {}) {
	if (pathname.startsWith('/__')) {
		return '';
	}

	const src = buildClientEntryScriptUrl(pathname, adminPathnamePrefix);

	return /* html */ `<script type="module" src="${src}" defer></script>`;
}

/** @type {(pathname: string, adminPathnamePrefix?: string) => string} */
function resolveJsEntry(pathname, adminPathnamePrefix = '') {
	if (adminPathnamePrefix && pathname.startsWith(adminPathnamePrefix)) {
		return 'admin';
	}

	return 'main';
}

export { renderClientEntryScript };
