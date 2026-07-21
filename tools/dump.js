#!/usr/bin/env node

import { log } from '#core/common/lib/log.js';
import { closeDbPool } from '#core/server/lib/db.js';
import { createDbDump } from '#core/server/lib/db-dump.js';

const tables = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));

if (!tables.length) {
	console.error('site-core-dump: укажите таблицы: site-core-dump table1 table2 ...');
	process.exit(1);
}

try {
	await createDbDump({ tables, tablesForDeleting: [...tables].reverse() });
	log.info('✅ Резервное копирование выполнено');
} finally {
	await closeDbPool();
}
