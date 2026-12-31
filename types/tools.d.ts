/** Опции проверки счётчиков `version.*`; `links` дополняют `DEFAULT_LINKS` по ключу. */
type AssetVersionOptions = {
	/** Связи «ключ реестра → glob'ы файлов»; пустой список снимает ключ из проверки. */
	links?: Record<string, readonly string[]>;
	/** Путь к файлу реестра относительно корня издания. */
	registryFile?: string;
};

/** Одна находка счётчиков ассетов: дельта между рабочим деревом и HEAD. */
type AssetVersionViolation = {
	detail: string;
	file: string;
	/** Значение счётчика в HEAD. */
	head: number;
	line: number;
	/** Ключ реестра: `CSS`, `JS`. */
	name: string;
	/** `over-bumped`, `unlinked-key` или `unrelated-bump`. */
	rule: string;
	/** Значение счётчика в рабочем дереве. */
	working: number;
};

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

/** Одна находка пина эталона: `dependencies.site-core` в `config/package.host.example.json` не равна `"version"` ядра. */
type ExamplePinViolation = {
	/** Отметка из пина; `null`, если пин не разобрался. */
	current: string | null;
	detail: string;
	/** Версия из `package.json` ядра. */
	expected: string;
	/** `pin-mismatch` или `pin-unparsed`. */
	rule: string;
	/** Значение `dependencies.site-core`, как оно записано в примере. */
	specifier: string;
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

type LangMarkerOptions = {
	/** Включённые правила; по умолчанию — оба, записанных в `agents/code-style.md`.
	 * Неизвестный идентификатор даёт `RangeError` вместо молча выключенной проверки. */
	rules?: readonly string[];
	/** Имена каталогов верхнего уровня, которые не читаются. */
	skippedDirs?: readonly string[];
};

type LangMarkerViolation = {
	detail: string;
	file: string;
	line: number;
	rule: string;
};

type LintViolation = {
	detail: string;
	file: string;
	line: number;
	/** Есть у проверок именования; у проверок структуры на этом месте `rule`. */
	name?: string;
	rule?: string;
};

type LoadHostAppResult = {
	closeApp: (server?: import('node:http').Server) => Promise<void>;
	createApp: (options?: CreateAppOptions) => import('node:http').Server;
};

type MaskLiteralsOptions = {
	/** Гасить и регулярные литералы: сканеру, которому нужно только объявление, кавычка
	 * внутри класса символов мешает читать код ниже. */
	blankRegexps?: boolean;
};

type PruneStalePagesResult = {
	/** Пустые каталоги, снятые вместе с удалёнными страницами. */
	directories: number;
	/** `index.html` прежней сборки, которых нет в текущем наборе страниц. */
	files: number;
};

type SourceBlock = {
	/** Позиция за концом блока. */
	end: number;
	/** `comment`, `quoted` или `template`: маркер читают только на `template`. */
	kind: string;
	/** Позиция начала блока. */
	start: number;
	/** Текст блока вместе с ограничителями. */
	text: string;
};

/** Одна находка языка заголовков: `describe`/`test` с заголовком без кириллицы. */
type SuiteLanguageViolation = {
	/** Вызов, чей заголовок нашли: `describe`, `it` или `test`. */
	call: string;
	detail: string;
	file: string;
	line: number;
	/** `title-language`. */
	rule: string;
	/** Заголовок, как он записан в исходнике. */
	title: string;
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
