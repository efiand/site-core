/** Одна проверка счётчиков `version`: тест над деревом вызывающей стороны. */
type AssetVersionSuite = {
	/** Причина, по которой тест регистрируется пропущенным: сравнивать правку не с чем,
	 * молчание здесь читалось бы как «проверка прошла». */
	skip?: string;
	title: string;
	violations: AssetVersionViolation[];
};

type AssetVersionTestsOptions = {
	/** Связи «ключ реестра → glob'ы файлов»; дополняют `DEFAULT_LINKS` по ключу. */
	links?: Record<string, readonly string[]>;
	/** Путь к файлу реестра относительно корня издания. */
	registryFile?: string;
	/** Корень проверяемого дерева; на хосте — `'.'`. */
	root?: string;
	/** Имя suite; по умолчанию — `Проект/кеш-бастинг ассетов`. */
	suite?: string;
};

declare function collectAssetVersionViolations(options?: AssetVersionTestsOptions): AssetVersionSuite[];

declare function registerAssetVersionTests(options?: AssetVersionTestsOptions): void;
