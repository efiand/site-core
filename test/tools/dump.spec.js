import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createEntityDump } from '#core/server/lib/db-dump-entity.js';

describe('Инструменты/dump', () => {
	test('createEntityDump формирует INSERT и DELETE prepend через createDbDump tables', () => {
		const sql = createEntityDump('tags', [{ id: 1, title: "O'Brien" }]);

		assert.match(sql, /INSERT INTO tags \(id, title\)/);
		assert.match(sql, /VALUES\s*\(\s*1,\s*'O''Brien'\s*\)/);
	});

	test('createEntityDump возвращает пустую строку для пустых rows', () => {
		assert.equal(createEntityDump('tags', []), '');
	});
});
