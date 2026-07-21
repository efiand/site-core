type ComponentInitiator = (element: HTMLElement) => void;

type CreateAsyncFragmentNavOptions = {
	cardsSelector?: string;
	fragmentParam?: string;
	linkSelector?: string;
	onNavigate?: (href: string, title: string) => void;
	scrollTarget?: boolean;
	titlePattern?: RegExp;
};

type CreateEditorInitOptions = {
	allowedClassNames?: Set<string>;
	allowedTags?: Set<string>;
	tinymceVendorUrl?: string;
	toolbar?: string;
	validElements?: string;
};

type DbDumpOptions = {
	tables: string[];
	tablesForDeleting: string[];
};

type DbItem = {
	id: number | string;
	title: string;
};

type ImageProcessorOptions = {
	projectRoot?: string;
	resolveOutputPath: (dir: string, outputName: string, ext: 'avif' | 'webp') => string;
	resolveVariants: (context: ResolveVariantsContext) => ImageVariant[] | Promise<ImageVariant[]>;
};

type ImageVariant = {
	outputName: string;
	transform: (source: import('sharp').Sharp) => import('sharp').Sharp;
};

type PageCache = {
	contentType: string;
	template: string;
};

type ResolveVariantsContext = {
	dir: string;
	name: string;
	source: import('sharp').Sharp;
};

type SelectParams = {
	endpoint?: string;
	isAddingSupport?: boolean;
	isEmptySupport?: boolean;
	isRequired?: boolean;
	label?: string;
	name: string;
	options: DbItem[];
	selectedValues?: (number | string)[];
};

type TextareaParams = {
	className?: string;
	isArticle?: boolean;
	isEditor?: boolean;
	isRequired?: boolean;
	label?: string;
	maxlength?: number;
	name: string;
	rows?: number;
	value?: string;
};
