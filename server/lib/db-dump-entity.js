/** @type {(tableName: string, rows: object[]) => string} */
function createEntityDump(tableName, rows) {
	if (!rows.length) {
		return '';
	}

	const values = rows.map((row) => Object.values(row).map(stringifyCell).join(', ')).join('),\n(');
	const columns = Object.keys(rows[0]).join(', ');
	return /* sql */ `INSERT INTO ${tableName} (${columns}) VALUES
(${values});`;
}

/**
 * @param {boolean | Buffer | Date | null | number | string} value
 * @returns {string}
 */
function stringifyCell(value) {
	if (value === null) {
		return 'null';
	}

	if (typeof value === 'string') {
		const safeValue = value.trim().replace(/(?<apos>')/gu, '$<apos>$<apos>');
		return `'${safeValue}'`;
	}

	if (value instanceof Date) {
		return `'${value.toISOString().replace('T', ' ').slice(0, -1)}'`;
	}

	if (value instanceof Buffer) {
		return value.toString();
	}

	return `${value}`;
}

export { createEntityDump };
