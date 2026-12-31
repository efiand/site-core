/// <reference path="../types/index.d.ts" />

/** Имена, которые репозиторий не выбирает, и глаголы ядра: хост дополняет оба списка,
 * а не заменяет их. */
declare const DEFAULT_ALLOWED_NAMES: readonly string[];
declare const DEFAULT_FUNCTION_VERBS: readonly string[];

declare function checkFunctionNaming(root?: string, options?: FunctionNamingOptions): FunctionNamingViolation[];
declare function checkRegexpNaming(
	root?: string,
	options?: { skippedDirs?: readonly string[] },
): FunctionNamingViolation[];
declare function checkTemplateSuffix(
	root?: string,
	options?: { skippedDirs?: readonly string[] },
): FunctionNamingViolation[];
declare function collectFunctionNames(source: string): { line: number; name: string }[];
declare function collectRegexpDeclarations(
	lines: string[],
): { kind: string; line: number; name: string; top: boolean }[];
declare function collectSourceFiles(dir: string, root: string, skippedDirs?: readonly string[]): string[];
declare function countRegexpElements(value: string): number;
declare function formatRegexpNamingViolations(violations: FunctionNamingViolation[]): string;
declare function maskComments(source: string): string;
declare function runRegexpNamingCheck(root?: string, options?: { skippedDirs?: readonly string[] }): number;

export {
	DEFAULT_ALLOWED_NAMES,
	DEFAULT_FUNCTION_VERBS,
	checkFunctionNaming,
	checkRegexpNaming,
	checkTemplateSuffix,
	collectFunctionNames,
	collectRegexpDeclarations,
	collectSourceFiles,
	countRegexpElements,
	formatRegexpNamingViolations,
	maskComments,
	runRegexpNamingCheck,
};
