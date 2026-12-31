type FormLabelParams = {
	isRequired?: boolean;
	label?: string;
	name: string;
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
