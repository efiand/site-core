/** Одна проверка именования: заголовок теста и найденные нарушения. */
type NamingSuite = {
	title: string;
	violations: FunctionNamingViolation[];
};

type NamingTestsOptions = {
	/** Корень проверяемого дерева; на хосте — `'.'`. */
	root?: string;
	/** Каталоги, которые не читаются помимо служебных. */
	skippedDirs?: readonly string[];
	/** Имя suite; по умолчанию — `Проект/именование кода`. */
	suite?: string;
	/** Каталоги, снимаемые только у проверки `Template`; по умолчанию `['test']`, складываются
	 * с общими `skippedDirs`. Пустой список возвращает проверку на спеки. */
	templateSkippedDirs?: readonly string[];
	/** Глаголы издания; дополняют `DEFAULT_FUNCTION_VERBS`, а не заменяют их. */
	verbs?: readonly string[];
};

declare function collectNamingViolations(options?: NamingTestsOptions): NamingSuite[];

declare function registerNamingTests(options?: NamingTestsOptions): void;
