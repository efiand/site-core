import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { capitalize } from '#core/common/lib/capitalize.js';

describe('Общее/Capitalize', () => {
	test('поднимает первую букву', () => {
		assert.equal(capitalize('рецепт'), 'Рецепт');
		assert.equal(capitalize(''), '');
	});
});
