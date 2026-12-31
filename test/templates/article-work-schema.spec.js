/// <reference path="../../types/index.d.ts" />

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setSiteConfig } from '#core/common/lib/site-config.js';
import { renderArticleHead } from '#core/common/templates/article-work-schema.js';

describe('Общее/article-work-schema', () => {
	test('renderArticleHead пустой без articleWork и articleSeries', () => {
		setSiteConfig({
			author: 'Автор',
			baseHost: 'example.com',
			projectTitle: 'example',
		});

		assert.equal(renderArticleHead({ pathname: '/' }), '');
	});

	test('renderArticleHead рендерит home graph', () => {
		setSiteConfig({
			author: 'Автор',
			baseHost: 'example.com',
			projectTitle: 'example',
		});

		const markup = renderArticleHead({
			articleSeries: [{ id: 'poem', title: 'Полдень' }],
			pathname: '/',
		});
		const match = markup.match(/<script type="application\/ld\+json">(.+)<\/script>/s);
		const schema = JSON.parse(match?.[1] ?? '{}');

		assert.strictEqual(schema['@context'], 'https://schema.org');
		assert.ok(schema['@graph'].some((/** @type {{ '@type'?: string }} */ node) => node['@type'] === 'WebSite'));
	});

	test('renderArticleHead рендерит work schema с dateCreated и datePublished', () => {
		setSiteConfig({
			author: 'Автор',
			baseHost: 'example.com',
			projectTitle: 'example',
		});

		const markup = renderArticleHead({
			articleWork: {
				bookSlug: 'poem',
				bookTitle: 'Полдень',
				createdTime: '2003-04-19',
			},
			pathname: '/poem/1',
			publishedTime: '2026-06-14T12:00:00.000Z',
			title: 'Северный ветер',
		});
		const match = markup.match(/<script type="application\/ld\+json">(.+)<\/script>/s);
		const schema = JSON.parse(match?.[1] ?? '{}');

		assert.strictEqual(schema['@type'], 'CreativeWork');
		assert.strictEqual(schema.dateCreated, '2003-04-19');
		assert.strictEqual(schema.datePublished, '2026-06-14T12:00:00.000Z');
		// Фрагмент серии строится по слагу сборника: `bookSlug: 'poem'` даёт `/#poem` в `@id`.
		assert.strictEqual(schema.isPartOf['@id'], 'https://example.com/#poem');
		assert.match(markup, /property="article:publisher" content="https:\/\/example.com\/#author"/);
		// Год копирайта выводится из даты написания — отдельного поля в метаданных нет.
		assert.strictEqual(schema.copyrightYear, '2003');
		assert.match(markup, /name="copyright" content="© Автор, 2003"/);
	});

	test('renderArticleHead без года не рендерит плашку копирайта и поле схемы', () => {
		setSiteConfig({
			author: 'Автор',
			baseHost: 'example.com',
			projectTitle: 'example',
		});

		const markup = renderArticleHead({
			articleWork: {
				bookSlug: 'poem',
				bookTitle: 'Полдень',
				createdTime: '',
			},
			pathname: '/poem/1',
			title: 'Без даты',
		});
		const match = markup.match(/<script type="application\/ld\+json">(.+)<\/script>/s);
		const schema = JSON.parse(match?.[1] ?? '{}');

		assert.doesNotMatch(markup, /name="copyright"/);
		assert.equal('copyrightYear' in schema, false);
	});

	test('renderArticleHead не приписывает dateCreated несуществующий день', () => {
		setSiteConfig({
			author: 'Автор',
			baseHost: 'example.com',
			projectTitle: 'example',
		});

		/** @type {[SiteDatePrecision, string][]} */
		const cases = [
			['day', '1959-01-01'],
			['month', '1959-01'],
			['year', '1959'],
		];

		for (const [createdPrecision, expected] of cases) {
			const markup = renderArticleHead({
				articleWork: {
					bookSlug: 'sbornik',
					bookTitle: 'Полдень',
					createdPrecision,
					createdTime: '1959-01-01',
				},
				pathname: '/sbornik/pervoe-stikhotvorenie',
				publishedTime: '2026-06-14T12:00:00.000Z',
				title: 'Первое стихотворение',
			});
			const match = markup.match(/<script type="application\/ld\+json">(.+)<\/script>/s);
			const schema = JSON.parse(match?.[1] ?? '{}');

			assert.strictEqual(schema.dateCreated, expected, `точность ${createdPrecision}`);
			// Дата публикации — реальный снимок файла, её точность данных о написании не касается.
			assert.strictEqual(schema.datePublished, '2026-06-14T12:00:00.000Z');
		}
	});
});
