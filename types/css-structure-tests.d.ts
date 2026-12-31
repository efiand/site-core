/** Одна проверка структуры: правило, его заголовок и найденные нарушения. */
type CssStructureSuite = {
	rule: string;
	title: string;
	violations: CssStructureViolation[];
};

type CssStructureTestsOptions = {
	/** Классы, которым разрешено стоять в файле чужого блока: DOM сторонних виджетов. */
	allowedClasses?: readonly string[];
	/** Проверять и файлы ядра (`.core.css`); на хосте их правит ядро. */
	includeCoreFiles?: boolean;
	/** Корень проверяемого дерева; на хосте — `'.'`. */
	root?: string;
	/** Проверяемые правила; по умолчанию — все объявленные ядром. */
	rules?: readonly string[];
	/** Имя suite; по умолчанию — `Стили/структура файлов`. */
	suite?: string;
};

declare function collectCssStructureViolations(options?: CssStructureTestsOptions): CssStructureSuite[];

declare function registerCssStructureTests(options?: CssStructureTestsOptions): void;
