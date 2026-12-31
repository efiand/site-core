type DbDumpOptions = {
	tables: string[];
	tablesForDeleting: string[];
};

type DbItem = {
	id: number | string;
	title: string;
};
