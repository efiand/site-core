import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { getPageFromCache, recordPagesCache, resetPageCache } from '#core/server/lib/pages-cache.js';

describe('Сервер/Кеш страниц', () => {
	afterEach(() => {
		resetPageCache();
	});

	test('recordPagesCache и getPageFromCache для canonical', () => {
		const data = { contentType: 'text/html; charset=utf-8', template: '<html></html>' };

		recordPagesCache('/recipe/1', data);
		assert.deepStrictEqual(getPageFromCache('/recipe/1'), data);
		assert.equal(getPageFromCache('/recipe/1', true), null);
	});

	test('recordPagesCache и getPageFromCache для fragment', () => {
		const data = { contentType: 'text/html; charset=utf-8', template: '<section></section>' };

		recordPagesCache('/structure', data, true);
		assert.deepStrictEqual(getPageFromCache('/structure', true), data);
		assert.equal(getPageFromCache('/structure'), null);
	});

	test('resetPageCache с prefix удаляет только совпадающие ключи', () => {
		recordPagesCache('/recipe/1', { contentType: 'text/html', template: 'a' });
		recordPagesCache('/recipe/2', { contentType: 'text/html', template: 'b' });
		recordPagesCache('/blog/1', { contentType: 'text/html', template: 'c' });
		recordPagesCache('/structure', { contentType: 'text/html', template: 'd' }, true);

		resetPageCache('/recipe');

		assert.equal(getPageFromCache('/recipe/1'), null);
		assert.equal(getPageFromCache('/recipe/2'), null);
		assert.deepStrictEqual(getPageFromCache('/blog/1')?.template, 'c');
		assert.deepStrictEqual(getPageFromCache('/structure', true)?.template, 'd');
	});

	test('resetPageCache без prefix очищает оба кеша', () => {
		recordPagesCache('/', { contentType: 'text/html', template: 'a' });
		recordPagesCache('/', { contentType: 'text/html', template: 'b' }, true);

		resetPageCache();

		assert.equal(getPageFromCache('/'), null);
		assert.equal(getPageFromCache('/', true), null);
	});
});
