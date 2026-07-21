import path from 'node:path';
import { getSiteConfig } from '#core/common/lib/site-config.js';
import { STATIC_MIME_TYPES } from '#core/common/lib/static-mime-types.js';

/** @type {(filename: string) => Promise<{ contentType: string; file: ArrayBuffer }>} */
async function download(filename) {
	const url = await getUrl(filename, 'download');
	const response = await fetch(url);
	const file = await response.arrayBuffer();

	return {
		contentType: STATIC_MIME_TYPES[path.extname(filename)] || 'application/octet-stream',
		file,
	};
}

/** @type {(filename: string, mode: 'download' | 'upload') => Promise<string>} */
async function getUrl(filename, mode) {
	const append = mode === 'upload' ? '&overwrite=true' : '';
	const appName = getYandexDiskAppName();

	const response = await fetch(
		`https://cloud-api.yandex.net/v1/disk/resources/${mode}?path=app:/${appName}/${filename}&fields=href${append}`,
		{ headers: { Authorization: `OAuth ${process.env.YADISK_TOKEN}` } },
	);
	const { href } = await response.json();
	return href.toString();
}

/** @type {() => string} */
function getYandexDiskAppName() {
	const { yandexDiskAppName } = getSiteConfig();
	if (!yandexDiskAppName) {
		throw new Error('yandexDiskAppName is not configured');
	}
	return yandexDiskAppName;
}

/** @type {() => boolean} */
function isYandexDiskConfigured() {
	return Boolean(getSiteConfig().yandexDiskAppName && process.env.YADISK_TOKEN);
}

/** @type {(filename: string, payload: string | import('node:buffer').WithImplicitCoercion<ArrayLike<number>>) => Promise<void>} */
async function upload(filename, payload) {
	if (!process.env.YADISK_TOKEN || !getSiteConfig().yandexDiskAppName) {
		return;
	}

	const url = await getUrl(filename, 'upload');
	await fetch(url, {
		body: Buffer.from(payload),
		method: 'PUT',
	});
}

export { download, isYandexDiskConfigured, upload };
