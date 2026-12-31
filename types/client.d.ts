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

type LoadScriptOptions = {
	async?: boolean;
	defer?: boolean;
	type?: string;
};
