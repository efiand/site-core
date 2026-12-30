/// <reference path="../../types/index.d.ts" />

import { fonts as defaultFonts } from '#core/common/generated/fonts.js';
import {
	ARTICLE_OGP_PREFIX,
	DEFAULT_HTML_PREFIX,
	OGP_PREFIX_ARTICLE,
	OGP_PREFIX_OG,
	buildHtmlPrefix,
} from '#core/common/lib/html-prefix.js';
import { getSiteConfig } from '#core/common/lib/site-config.js';
import { renderArticleHead } from '#core/common/templates/article-work-schema.js';
import { renderCookieConsent } from '#core/common/templates/cookie-consent.js';
import { renderDocumentTitle } from '#core/common/templates/document-title.js';
import { renderFaviconLinks } from '#core/common/templates/favicon-links.js';
import { renderFontPreloads } from '#core/common/templates/font-preloads.js';
import { renderPageAssets } from '#core/common/templates/page-assets.js';

/** @type {(options: CreateRenderPageOptions) => (data: LayoutData) => Promise<string>} */
function createRenderPage({
	adminPathnamePrefix = '',
	documentTitleSuffix = '',
	faviconPrefix: siteFaviconPrefix = '',
	fonts: fontsOption,
	getHtmlPrefix,
	getPageAssetsOptions,
	getUrlMeta,
	headExtras = '',
	htmlLang = 'ru',
	htmlPrefix = DEFAULT_HTML_PREFIX,
	ogImage: siteOgImage = '/images/og.webp',
	ogImageHeight: siteOgImageHeight = 630,
	ogImageWidth: siteOgImageWidth = 1200,
	renderLayout,
	renderPageAssetsFn,
	resolveRenderLayout,
	shouldRenderCookieConsent,
}) {
	const fonts = fontsOption ?? defaultFonts;

	return async function renderPage({
		author,
		description = getSiteConfig().projectDescription,
		documentTitle: documentTitleOverride = '',
		faviconPrefix = siteFaviconPrefix,
		headTemplate = '',
		heading = '',
		articleSeries,
		articleWork,
		ogImage = siteOgImage,
		ogImageHeight = siteOgImageHeight,
		ogImageWidth = siteOgImageWidth,
		ogPathname,
		ogType = 'website',
		pageTemplate = '',
		pathname = '',
		publishedTime,
		title = '',
		webAppTitle,
		...layoutRest
	}) {
		const { author: configAuthor, baseHost, baseUrl, projectTitle } = getSiteConfig();
		const authorValue = author ?? configAuthor;
		const siteName = baseHost || projectTitle;

		const layoutData = {
			articleSeries,
			articleWork,
			author: authorValue,
			description,
			faviconPrefix,
			heading,
			ogPathname,
			ogType,
			pageTemplate,
			pathname,
			publishedTime,
			title,
			webAppTitle,
			...layoutRest,
		};
		const baseDocumentTitle =
			documentTitleOverride || renderDocumentTitle([title, pathname === '/' ? '' : heading].filter(Boolean));
		const documentTitle = documentTitleSuffix ? `${baseDocumentTitle}${documentTitleSuffix}` : baseDocumentTitle;
		const htmlPrefixRaw = getHtmlPrefix ? getHtmlPrefix(layoutData) : htmlPrefix;
		const htmlPrefixValue = ensureArticleHtmlPrefix(htmlPrefixRaw, ogType);
		const pageAssetsOptions = getPageAssetsOptions
			? getPageAssetsOptions(layoutData)
			: { adminPathnamePrefix, pathname };
		const urlMetaTemplate = getUrlMeta
			? getUrlMeta(pathname, baseUrl, layoutData)
			: renderUrlMeta(pathname, baseUrl, ogPathname);
		const webAppTitleValue = webAppTitle ?? projectTitle;
		const authorMetaTemplate = renderAuthorMeta(authorValue, baseUrl, ogType, publishedTime);
		const articleHeadTemplate = renderArticleHead(layoutData);
		const descriptionTemplate = description
			? /* html */ `
				<meta name="description" content="${description}">
				<meta property="og:description" content="${description}">
			`
			: '';
		const pageAssetsTemplate = renderPageAssetsFn
			? await renderPageAssetsFn(pageAssetsOptions)
			: renderPageAssets(pageAssetsOptions);

		return /* html */ `
			<!DOCTYPE html>
			<html lang="${htmlLang}" prefix="${htmlPrefixValue}">
			<head>
				<meta charset="UTF-8">
				<meta name="viewport" content="width=device-width, initial-scale=1">
				<meta name="apple-mobile-web-app-title" content="${webAppTitleValue}">
				<meta name="apple-mobile-web-app-capable" content="yes">
				<meta name="mobile-web-app-capable" content="yes">

				<title>${documentTitle}</title>
				${urlMetaTemplate}
				<meta property="og:title" content="${documentTitle}">
				<meta property="og:locale" content="ru_RU">
				<meta property="og:type" content="${ogType}">
				<meta property="og:site_name" content="${siteName}">
				<meta property="og:image" content="${ogImage}">
				<meta property="og:image:width" content="${ogImageWidth}">
				<meta property="og:image:height" content="${ogImageHeight}">

				${descriptionTemplate}
				${authorMetaTemplate}
				${articleHeadTemplate}
				${pageAssetsTemplate}
				${renderFaviconLinks({ faviconPrefix })}
				${renderFontPreloads(fonts)}
				${headExtras}
				${headTemplate}
			</head>

			${renderBody(layoutData, pathname, renderLayout, resolveRenderLayout, shouldRenderCookieConsent)}
			</html>
		`;
	};
}

/** @type {(prefix: string, ogType: string) => string} */
function ensureArticleHtmlPrefix(prefix, ogType) {
	if (ogType !== 'article' || prefix.includes(ARTICLE_OGP_PREFIX)) {
		return prefix;
	}

	return buildHtmlPrefix([OGP_PREFIX_OG, OGP_PREFIX_ARTICLE]);
}

/** @type {(author: string, baseUrl: string, ogType: string, publishedTime?: string) => string} */
function renderAuthorMeta(author, baseUrl, ogType, publishedTime) {
	if (!author) {
		return '';
	}

	const articleAuthor = baseUrl ? `${baseUrl}/#author` : author;
	const authorTemplate = /* html */ `<meta name="author" content="${author}">`;

	if (ogType !== 'article') {
		return authorTemplate;
	}

	const publishedTimeTemplate = publishedTime
		? /* html */ `
		<meta property="article:published_time" content="${publishedTime}">`
		: '';

	return /* html */ `
		${authorTemplate}
		<meta property="article:author" content="${articleAuthor}">${publishedTimeTemplate}
	`;
}

/** @type {RenderPageBodyFn} */
function renderBody(layoutData, pathname, renderLayout, resolveRenderLayout, shouldRenderCookieConsent) {
	const layoutFn = resolveRenderLayout ? resolveRenderLayout(pathname, layoutData) : renderLayout;
	const isCookieConsentEnabled = shouldRenderCookieConsent ? shouldRenderCookieConsent(pathname) : true;
	const cookieConsentTemplate = isCookieConsentEnabled
		? renderCookieConsent({ pathname, requestPathname: layoutData.ogPathname })
		: '';

	return /* html */ `
		<body>
			${layoutFn(layoutData)}
			${cookieConsentTemplate}
		</body>
	`;
}

/** @type {(pathname: string, baseUrl: string, ogPathname?: string) => string} */
function renderUrlMeta(pathname, baseUrl, ogPathname) {
	if (!pathname) {
		return /* html */ `<meta name="robots" content="noindex, nofollow">`;
	}

	if (pathname.startsWith('/__')) {
		return '';
	}

	const ogUrlPath = ogPathname ?? pathname;

	return /* html */ `
		<meta property="og:url" content="${baseUrl}${ogUrlPath}">
		<link rel="canonical" href="${baseUrl}${pathname}">
	`;
}

export { createRenderPage };
