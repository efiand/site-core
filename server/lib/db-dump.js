/// <reference path="../../types/index.d.ts" />

import { processDb } from '#core/server/lib/db.js';
import { createEntityDump } from '#core/server/lib/db-dump-entity.js';
import { upload } from '#core/server/lib/yandex-disk.js';

/** @type {(options: DbDumpOptions) => Promise<void>} */
async function createDbDump({ tables, tablesForDeleting }) {
	const entities = await Promise.all(tables.map((table) => processDb(/* sql */ `SELECT * FROM ${table} ORDER BY id`)));
	const sqlPrepend = tablesForDeleting
		.map(
			(table) => /* sql */ `DELETE FROM ${table};
`,
		)
		.join('');
	const dumpedEntities = entities
		.map((entity, index) => createEntityDump(tables[index], /** @type {object[]} */ (entity)))
		.filter(Boolean);
	const dataJson = entities.reduce(
		(/** @type {Record<string, object[]>} */ acc, entity, index) => {
			acc[tables[index]] = /** @type {object[]} */ (entity);
			return acc;
		},
		/** @type {Record<string, object[]>} */ ({}),
	);

	const filename = `dump/${Date.now()}`;
	await Promise.all([
		upload(`${filename}.json`, JSON.stringify(dataJson)),
		upload(`${filename}.sql`, `${sqlPrepend}\n${dumpedEntities.join('\n\n')}`),
	]);
}

export { createDbDump };
