import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { parseSiteCoreGitPin } from '../../tools/pre-npm-ci-restore-lockfile.js';

describe('Инструменты/pre-npm-ci-restore-lockfile', () => {
	test('parseSiteCoreGitPin разбирает github: shorthand pin', () => {
		assert.deepEqual(parseSiteCoreGitPin('github:efiand/site-core#1.4.5'), {
			owner: 'efiand',
			repo: 'site-core',
			tag: '1.4.5',
		});
	});

	test('parseSiteCoreGitPin пропускает file: pin', () => {
		assert.equal(parseSiteCoreGitPin('file:../site-core'), null);
	});
});
