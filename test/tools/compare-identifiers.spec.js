import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { compareIdentifiers, getExpectedAlphabeticalOrder } from '../../tools/lib/compare-identifiers.js';

describe('Инструменты/compare-identifiers', () => {
	test('compareIdentifiers сравнивает кодовыми единицами UTF-16', () => {
		assert.ok(compareIdentifiers('headTemplate', 'heading') < 0);
		assert.equal(compareIdentifiers('title', 'title'), 0);
		assert.ok(compareIdentifiers('heading', 'headTemplate') > 0);
	});

	test('getExpectedAlphabeticalOrder совпадает с Sort Lines для headTemplate и heading', () => {
		assert.deepEqual(getExpectedAlphabeticalOrder(['heading', 'headTemplate']), ['headTemplate', 'heading']);
	});
});
