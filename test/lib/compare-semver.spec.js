import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { isNewerVersion } from '../../common/lib/compare-semver.js';

describe('Общее/compare-semver', () => {
	test('isNewerVersion сравнивает semver', () => {
		assert.equal(isNewerVersion('1.11.2', '1.11.1'), true);
		assert.equal(isNewerVersion('1.11.1', '1.11.2'), false);
		assert.equal(isNewerVersion('1.11.1', '1.11.1'), false);
	});
});
