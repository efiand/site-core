import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { parseSiteCoreGitPin } from '../../common/lib/parse-site-core-git-pin.js';

describe('Общее/parse-site-core-git-pin', () => {
	test('parseSiteCoreGitPin разбирает git+https pin', () => {
		assert.deepEqual(parseSiteCoreGitPin('git+https://github.com/efiand/site-core.git#1.0.2'), {
			owner: 'efiand',
			repo: 'site-core',
			tag: '1.0.2',
		});
	});

	test('parseSiteCoreGitPin разбирает github: shorthand pin', () => {
		assert.deepEqual(parseSiteCoreGitPin('github:efiand/site-core#1.1.3'), {
			owner: 'efiand',
			repo: 'site-core',
			tag: '1.1.3',
		});
	});

	test('parseSiteCoreGitPin пропускает file: pin', () => {
		assert.equal(parseSiteCoreGitPin('file:../site-core'), null);
	});
});
