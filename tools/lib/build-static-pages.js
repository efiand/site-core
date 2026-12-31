/// <reference path="../../types/index.d.ts" />

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { renderCookieConsentScriptSource } from '#core/common/lib/cookie-consent/script.js';
import { minifySitemap } from '#core/common/lib/minify-sitemap.js';
import { renderServiceWorkerScript } from '#core/common/lib/service-worker-script.js';
import { getSiteConfig } from '#core/common/lib/site-config.js';
import { getAppHost, waitForApp } from '#core/server/lib/http-server.js';
import { minifyHtml } from '#core/server/lib/minify-html.js';
import { pruneStalePages } from './prune-stale-pages.js';

const PRUNED_DIRS = ['./app/__', './public'];

/**
 * Статическая генерация HTML через running dev-server.
 *
 * @param {BuildStaticPagesOptions} options
 * @returns {BuildStaticPagesResult} Число успешно записанных страниц.
 */
async function buildStaticPages({ closeApp, createApp, onPageBuilt = logPageBuilt }) {
	const { buildPages } = getSiteConfig();
	const server = createApp({ isQuiet: true });
	/** @type {Set<string>} */
	const writtenFiles = new Set();
	let completedPages = 0;

	try {
		await waitForApp(server);
		const host = getAppHost(server);

		for (const url of buildPages) {
			const markup = await fetch(`${host}${url}`).then((res) => res.text());
			const target = getPageTargetPath(url);

			await mkdir(path.dirname(target), { recursive: true });
			await writeFile(target, url === '/sitemap.xml' ? minifySitemap(markup) : await minifyHtml(markup));
			writtenFiles.add(path.resolve(target));

			onPageBuilt?.(url);
			completedPages++;
		}

		await mkdir('./public', { recursive: true });
		await writeFile('./public/cookie-consent.js', renderCookieConsentScriptSource());
		await writeFile('./public/sw.js', renderServiceWorkerScript());

		// Страниц прежней сборки в наборе уже нет — остаются висеть и отдаваться с прод-хоста.
		// Каталог передаётся абсолютным путём: `keptFiles` сопоставляются так же.
		for (const dirRel of PRUNED_DIRS) {
			const { directories, files } = pruneStalePages(path.resolve(dirRel), writtenFiles);

			if (files > 0 || directories > 0) {
				console.info(`🧹 ${dirRel}: удалено устаревших страниц: ${files}, пустых каталогов: ${directories}.`);
			}
		}
	} finally {
		await closeApp(server);
	}

	console.info(`✅ Всего сгенерировано страниц: ${completedPages}`);

	return completedPages;
}

/**
 * Куда ложится страница URL: sitemap и корень — файлы в `public/`, остальное —
 * каталог с `index.html` (`/__…` — служебные страницы в `app/`, их отдаёт nginx по `internal`).
 *
 * @type {(url: string) => string}
 */
function getPageTargetPath(url) {
	if (url === '/') {
		return './public/index.html';
	}

	if (url === '/404.html') {
		return './public/404.html';
	}

	if (url === '/sitemap.xml') {
		return './public/sitemap.xml';
	}

	return `${url.startsWith('/__') ? './app' : './public'}${url}/index.html`;
}

/** @type {(url: string) => void} */
function logPageBuilt(url) {
	console.info(`Страница ${url} сгенерирована.`);
}

export { buildStaticPages };
