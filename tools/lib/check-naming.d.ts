/// <reference path="../types/index.d.ts" />

/** Имена, которые репозиторий не выбирает, и глаголы ядра: хост дополняет оба списка,
 * а не заменяет их. */
declare const DEFAULT_ALLOWED_NAMES: readonly string[];
declare const DEFAULT_FUNCTION_VERBS: readonly string[];

declare function checkFunctionNaming(root?: string, options?: FunctionNamingOptions): FunctionNamingViolation[];
declare function checkTemplateSuffix(
	root?: string,
	options?: { skippedDirs?: readonly string[] },
): FunctionNamingViolation[];
declare function collectFunctionNames(source: string): { line: number; name: string }[];
declare function collectSourceFiles(dir: string, root: string, skippedDirs?: readonly string[]): string[];
declare function maskComments(source: string): string;

export {
	DEFAULT_ALLOWED_NAMES,
	DEFAULT_FUNCTION_VERBS,
	checkFunctionNaming,
	checkTemplateSuffix,
	collectFunctionNames,
	collectSourceFiles,
	maskComments,
};
