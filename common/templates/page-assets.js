/// <reference path="../../types/index.d.ts" />

import { buildAssetQuery } from '#core/common/lib/asset-version.js';
import { getSiteConfig } from '#core/common/lib/site-config.js';
import { renderClientEntryScript } from '#core/common/templates/client-entry-script.js';

const DEFAULT_IMPORTMAP = {
	imports: {
		'#client/': '/client/',
		'#common/': '/common/',
		'#core/': '/core/',
	},
};

const DEV_INLINE_SCRIPT = /* js */ `
window.DEV=1;
const eventSource=new EventSource('/dev/watch');
function onMessage({data}){if(data==='reload'){eventSource.removeEventListener('message',onMessage);eventSource.close();window.location.reload();}}
eventSource.addEventListener('message',onMessage);
`.trim();

/** @type {(options: AdminCssLinkOptions) => string} */
function renderAdminCssLink({ adminPathnamePrefix = '', isDev, pathname, version }) {
	if (!adminPathnamePrefix || !pathname.startsWith(adminPathnamePrefix)) {
		return '';
	}

	if (isDev) {
		return /* html */ `<link rel="stylesheet" href="/client/css/admin.css">`;
	}

	return /* html */ `
		<link rel="stylesheet" href="/bundles/admin.css${buildAssetQuery(version.CSS)}">
	`;
}

/** @type {(options?: PageAssetsOptions) => string} */
function renderPageAssets({
	adminPathnamePrefix = '',
	cssEntry = 'main',
	devCssPath = '/client/css/main.css',
	importMap = DEFAULT_IMPORTMAP,
	pathname = '',
} = {}) {
	const { isDev, version } = getSiteConfig();
	const adminCssLinkTemplate = renderAdminCssLink({ adminPathnamePrefix, isDev, pathname, version });
	const clientEntryScriptTemplate = renderClientEntryScript({ adminPathnamePrefix, pathname });

	if (isDev) {
		return /* html */ `
			<link rel="stylesheet" href="${devCssPath}">
			${adminCssLinkTemplate}
			<script type="importmap">${JSON.stringify(importMap)}</script>
			<script>${DEV_INLINE_SCRIPT}</script>
			${clientEntryScriptTemplate}
		`;
	}

	return /* html */ `
		<link rel="stylesheet" href="/bundles/${cssEntry}.css${buildAssetQuery(version.CSS)}">
		${adminCssLinkTemplate}
		${clientEntryScriptTemplate}
	`;
}

export { renderPageAssets };
