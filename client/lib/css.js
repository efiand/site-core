import { buildAssetQuery } from '#core/common/lib/asset-version.js';
import { getSiteConfig } from '#core/common/lib/site-config.js';

/** @type {(url: string) => void} */
function loadCss(url) {
	const href = `href="${url}"`;

	if (!document.head.querySelector(`[${href}]`)) {
		document.head.insertAdjacentHTML('beforeend', /* html */ `<link rel="stylesheet" ${href}>`);
	}
}

/** @type {(entryName: string) => void} */
function loadCssEntry(entryName) {
	const { isDev, version } = getSiteConfig();
	const url = isDev ? `/client/css/${entryName}.css` : `/bundles/${entryName}.css${buildAssetQuery(version.CSS)}`;
	loadCss(url);
}

export { loadCss, loadCssEntry };
