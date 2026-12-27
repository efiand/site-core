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

type CssTextDecorationViolation = {
	/** Текст объявления, как в исходнике. */
	declaration: string;
	file: string;
	line: number;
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
