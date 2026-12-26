declare module 'fast-xml-validator' {
	export const SyntaxValidator: {
		validate(xml: string): true | { err: { col: number; line: number; msg: string } };
	};
}

declare module 'html-validate' {
	export function defineConfig<T>(config: T): T;

	export class HtmlValidate {
		constructor(config?: unknown);
		validateString(html: string): Promise<{
			results: Array<{ messages: Array<{ column: number; line: number; message: string; ruleUrl: string }> }>;
			valid: boolean;
		}>;
	}
}

declare module 'markdownlint-cli2' {
	export function main(options: {
		argv: string[];
		directory: string;
		logError?: (message: string) => void;
		logMessage?: (message: string) => void;
	}): Promise<number>;
}

declare module 'markdownlint-cli2/parsers/jsonc' {
	const jsoncParse: (text: string) => unknown;

	export default jsoncParse;
}

declare module 'posthtml-bem-linter' {
	export function lintBem(options: { content: string; log?: (...args: unknown[]) => void; name?: string }): {
		warningCount: number;
	};
}

declare module 'rolldown' {
	export function defineConfig<T>(config: T): T;

	type RolldownBuild = {
		close(): Promise<void>;
		generate(options: { format?: string; minify?: boolean }): Promise<{ output: Array<{ code: string }> }>;
	};

	type RolldownOptions = {
		cwd?: string;
		input?: string;
		output?: {
			file?: string;
			format?: string;
			minify?: boolean;
		};
		resolve?: {
			alias?: Record<string, string>;
		};
	};

	export function rolldown(options: RolldownOptions): Promise<RolldownBuild>;
}

declare module 'tinymce' {
	export interface Editor {
		dom: {
			getParent(element: Element, selector: string): Element | null;
			hasClass(element: Element, className: string): boolean;
			toggleClass(element: Element, className: string): void;
		};
		getContent(): string;
		off(event: string, handler: () => void): void;
		on(event: string, handler: () => void): void;
		save(): void;
		selection: {
			getSelectedBlocks(): Element[];
			getStart(): Element;
		};
		setContent(content: string): void;
		ui: {
			registry: {
				addButton(name: string, options: Record<string, unknown>): void;
				addToggleButton(name: string, options: Record<string, unknown>): void;
			};
		};
		undoManager: {
			transact(callback: () => void): void;
		};
	}

	export type RawEditorOptions = {
		[key: string]: unknown;
		content_css?: string | Record<string, unknown>;
		setup?: (editor: Editor) => void;
		target?: HTMLElement;
		valid_elements?: string;
	};

	export interface TinyMCE {
		init(options: RawEditorOptions): void;
	}

	export interface ToggleButtonApi {
		setActive(state: boolean): void;
	}

	const tinymce: TinyMCE;

	export default tinymce;
}

declare module 'tinymce/icons/default';
declare module 'tinymce/models/dom';
declare module 'tinymce/plugins/autoresize';
declare module 'tinymce/plugins/code';
declare module 'tinymce/plugins/link';
declare module 'tinymce/plugins/lists';
declare module 'tinymce/themes/silver';
