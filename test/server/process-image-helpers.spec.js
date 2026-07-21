import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { extractVariant, resizeVariant } from '#core/server/lib/process-image-helpers.js';

describe('Сервер/Process-image helpers', () => {
	test('resizeVariant возвращает variant с resize', () => {
		const variant = resizeVariant('photo@1x', 384);

		assert.equal(variant.outputName, 'photo@1x');
		assert.equal(typeof variant.transform, 'function');
	});

	test('extractVariant возвращает variant с extract', () => {
		const region = { height: 100, left: 0, top: 0, width: 200 };
		const variant = extractVariant('hero@2x', region);

		assert.equal(variant.outputName, 'hero@2x');
		assert.equal(typeof variant.transform, 'function');
	});
});
