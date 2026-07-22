import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { STATIC_MIME_TYPES, staticExtensions } from '#core/common/lib/static-mime-types.js';

describe('Общее/static-mime-types', () => {
	test('staticExtensions совпадает с ключами STATIC_MIME_TYPES', () => {
		assert.deepStrictEqual(staticExtensions, new Set(Object.keys(STATIC_MIME_TYPES)));
	});

	test('webp отдаётся как image/webp', () => {
		assert.strictEqual(STATIC_MIME_TYPES['.webp'], 'image/webp');
		assert.ok(staticExtensions.has('.webp'));
	});

	test('avif отдаётся как image/avif', () => {
		assert.strictEqual(STATIC_MIME_TYPES['.avif'], 'image/avif');
		assert.ok(staticExtensions.has('.avif'));
	});
});
