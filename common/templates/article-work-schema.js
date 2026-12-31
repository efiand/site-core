/// <reference path="../../types/index.d.ts" />

import { formatDateByPrecision } from '#core/common/lib/format-date-by-precision.js';
import { truncateDatetime } from '#core/common/lib/normalize-datetime.js';
import { getSiteConfig } from '#core/common/lib/site-config.js';

/** @type {(baseUrl: string, projectTitle: string, authorName: string, series: ArticleSeriesItem[]) => { '@graph': object[] }} */
function buildArticleHomeGraph(baseUrl, projectTitle, authorName, series) {
	const homeUrl = `${baseUrl}/`;
	const authorId = `${baseUrl}/#author`;
	const siteId = `${baseUrl}/#website`;

	return {
		'@graph': [
			{
				'@id': siteId,
				'@type': 'WebSite',
				inLanguage: 'ru',
				name: projectTitle,
				publisher: { '@id': authorId },
				url: homeUrl,
			},
			{
				'@id': `${baseUrl}/#webpage`,
				'@type': 'WebPage',
				about: { '@id': authorId },
				inLanguage: 'ru',
				isPartOf: { '@id': siteId },
				name: `${authorName} | ${projectTitle}`,
				url: homeUrl,
			},
			{
				'@id': authorId,
				'@type': 'Person',
				name: authorName,
				url: homeUrl,
				worksFor: { '@id': siteId },
			},
			...series.map(({ id, title }) => {
				const seriesId = `${baseUrl}/#${id}`;

				return {
					'@id': seriesId,
					'@type': 'CreativeWorkSeries',
					author: { '@id': authorId },
					name: title,
					url: seriesId,
				};
			}),
		],
	};
}

/** @type {(authorName: string) => { '@type': string; name: string }} */
function buildAuthorNode(authorName) {
	return {
		'@type': 'Person',
		name: authorName,
	};
}

/** @type {(data: LayoutData) => string} */
function renderArticleHead(data) {
	const { articleSeries, articleWork, pathname = '', publishedTime, title = '' } = data;

	if (articleWork) {
		return renderArticleWorkHead(articleWork, pathname, publishedTime, title);
	}

	if (pathname === '/' && articleSeries?.length) {
		return renderArticleHomeHead(articleSeries);
	}

	return '';
}

/** @type {(series: ArticleSeriesItem[]) => string} */
function renderArticleHomeHead(series) {
	const { author, baseUrl, projectTitle } = getSiteConfig();
	const schema = {
		'@context': 'https://schema.org',
		...buildArticleHomeGraph(baseUrl, projectTitle, author, series),
	};

	return /* html */ `<script type="application/ld+json">${JSON.stringify(schema)}</script>`;
}

/**
 * `dateCreated` усекается до `createdPrecision`: заполнитель несуществующего дня (`1994-01-01`
 * там, где известен только год) в схеме читается как утверждение о точной дате. Информации не
 * теряется: `copyrightYear` выводится из той же `createdTime` — отдельного поля в метаданных нет,
 * и рассогласовать год копирайта с годом написания теперь нельзя. Если года в данных нет,
 * снимаются и `copyrightYear`, и `<meta name="copyright">` — плашка «© Автор, » с висячей запятой
 * ничего не утверждает.
 *
 * Поле называется `bookSlug`, а не `bookId`: в `@id` серии попадает слаг сборника — тот же,
 * что хост кладёт в `ArticleSeriesItem.id` главной (`/sbornik` → `/#sbornik`).
 *
 * @type {(work: ArticleWorkMeta, pathname: string, publishedTime: string | undefined, title: string) => string}
 */
function renderArticleWorkHead(work, pathname, publishedTime, title) {
	const { author, baseUrl } = getSiteConfig();
	const { bookSlug, bookTitle, createdPrecision = 'day', createdTime } = work;
	const bookFragmentId = `${baseUrl}/#${bookSlug}`;
	const copyrightYear = formatDateByPrecision(createdTime, 'year');
	const url = `${baseUrl}${pathname}`;
	const schema = {
		'@context': 'https://schema.org',
		'@id': `${url}#work`,
		'@type': 'CreativeWork',
		author: buildAuthorNode(author),
		copyrightHolder: {
			'@type': 'Person',
			name: author,
		},
		...(copyrightYear ? { copyrightYear } : {}),
		dateCreated: truncateDatetime(createdTime, createdPrecision),
		...(publishedTime ? { datePublished: publishedTime } : {}),
		headline: title,
		inLanguage: 'ru',
		isPartOf: {
			'@id': bookFragmentId,
			'@type': 'CreativeWorkSeries',
			name: bookTitle,
			url: bookFragmentId,
		},
		mainEntityOfPage: {
			'@id': url,
			'@type': 'WebPage',
		},
		name: title,
		url,
	};

	return /* html */ `
		<meta property="article:publisher" content="${baseUrl}/#author">
		${copyrightYear ? /* html */ `<meta name="copyright" content="© ${author}, ${copyrightYear}">` : ''}
		<script type="application/ld+json">${JSON.stringify(schema)}</script>
	`;
}

export { renderArticleHead };
