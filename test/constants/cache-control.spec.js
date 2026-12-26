import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { NON_CACHEABLE_DIRECTIVE_PATTERN, PRIVATE_NO_STORE } from '#core/common/constants/cache-control.js';

describe('Общее/cache-control', () => {
	test('приватные и нулевые директивы считаются некэшируемыми', () => {
		for (const header of ['no-store', 'no-cache', 'private', 'max-age=0', 'public, max-age=0', 'No-Cache']) {
			assert.equal(NON_CACHEABLE_DIRECTIVE_PATTERN.test(header), true, header);
		}
	});

	test('публичные значения остаются кэшируемыми', () => {
		for (const header of ['', 'public, max-age=2592000', 'max-age=31536000, immutable', 's-maxage=0']) {
			assert.equal(NON_CACHEABLE_DIRECTIVE_PATTERN.test(header), false, header);
		}
	});

	test('PRIVATE_NO_STORE попадает под собственный паттерн', () => {
		assert.equal(NON_CACHEABLE_DIRECTIVE_PATTERN.test(PRIVATE_NO_STORE), true);
	});
});
