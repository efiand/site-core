type BuildStaticPagesOptions = {
	closeApp: (server?: import('node:http').Server) => Promise<void>;
	createApp: (options?: CreateAppOptions) => import('node:http').Server;
	/**
	 * Вызывается после успешной записи каждой страницы на диск.
	 * По умолчанию — `console.info(\`Страница ${url} сгенерирована.\`)`.
	 * Итоговая строка `✅ Всего сгенерировано страниц: N` выводится всегда (не через колбэк).
	 */
	onPageBuilt?: (url: string) => void;
};

type BuildStaticPagesResult = Promise<number>;

type ConstOrderViolation = {
	expected: string[];
	file: string;
	names: string[];
};

type CssHexViolation = {
	color: string;
	file: string;
	line: number;
};

type CssStructureOptions = {
	/** Классы, которым разрешено стоять в файле чужого блока: DOM сторонних виджетов. */
	allowedClasses?: readonly string[];
	/** Проверять и файлы ядра (`.core.css`); по умолчанию их правит ядро, а не хост. */
	includeCoreFiles?: boolean;
	/** Включённые правила; по умолчанию — те, что записаны в `agents/code-style.md`. */
	rules?: readonly string[];
};

type CssStructureViolation = {
	detail: string;
	file: string;
	line: number;
	rule: string;
};

type CssTextDecorationViolation = {
	/** Текст объявления, как в исходнике. */
	declaration: string;
	file: string;
	line: number;
};

type FunctionNamingOptions = {
	/** Имена, которые репозиторий не выбирает; дополняют `DEFAULT_ALLOWED_NAMES`. */
	allowedNames?: readonly string[];
	/** Каталоги, которые не читаются помимо служебных. */
	skippedDirs?: readonly string[];
	/** Глаголы издания; дополняют `DEFAULT_FUNCTION_VERBS`, а не заменяют их. */
	verbs?: readonly string[];
};

type FunctionNamingViolation = {
	detail: string;
	file: string;
	line: number;
	name: string;
	rule: string;
};

type FunctionOrderViolation = {
	expected: string[];
	file: string;
	names: string[];
};

type FunctionSpacingViolation = {
	after: string;
	before: string;
	file: string;
};

type JsdocFormattingViolation = {
	file: string;
	line: number;
	message: string;
};

type LoadHostAppResult = {
	closeApp: (server?: import('node:http').Server) => Promise<void>;
	createApp: (options?: CreateAppOptions) => import('node:http').Server;
};

type PruneStalePagesResult = {
	/** Пустые каталоги, снятые вместе с удалёнными страницами. */
	directories: number;
	/** `index.html` прежней сборки, которых нет в текущем наборе страниц. */
	files: number;
};

type TypeMemberOrderViolation = {
	expected: string[];
	file: string;
	names: string[];
	typePath: string;
};

type TypeOrderViolation = {
	expected: string[];
	file: string;
	names: string[];
};

type TypographyEdit = {
	from: string;
	sourceIndex: number;
	to: string;
};

type TypographyFixResult = {
	appliedEdits: number;
	files: string[];
};

type TypographyLiteral = {
	body: string;
	contentStart: number;
};

type TypographyUnit = {
	/** Абсолютный offset символа в исходнике; -1 — позиция не восстановима. */
	offsets: number[];
	text: string;
};

type TypographyViolation = {
	/** Позиционные замены, готовые к записи в исходник; пусто — правка только ручная. */
	edits: TypographyEdit[];
	file: string;
	fixed: string;
	line: number;
	text: string;
};
