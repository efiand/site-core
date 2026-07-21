import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const coreRoot = fileURLToPath(new URL('../..', import.meta.url));

describe('Инструменты/images', () => {
	test('site-core-dump завершается с ошибкой без таблиц', () => {
		const result = spawnSync(process.execPath, [path.join(coreRoot, 'tools/dump.js')], {
			cwd: coreRoot,
			encoding: 'utf8',
		});

		assert.notEqual(result.status, 0);
		assert.match(result.stderr, /site-core-dump/);
	});
});
