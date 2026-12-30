/// <reference path="../types/index.d.ts" />

/** Правила, записанные в `agents/code-style.md`, и весь набор, который хост может включить. */
declare const ALL_CSS_STRUCTURE_RULES: readonly string[];
declare const DEFAULT_CSS_STRUCTURE_RULES: readonly string[];

declare function checkCssStructure(root?: string, options?: CssStructureOptions): CssStructureViolation[];
declare function checkFileStructure(params: {
	allowedClasses?: readonly string[];
	filePath: string;
	rules?: readonly string[];
	source: string;
}): CssStructureViolation[];
declare function formatCssStructureViolations(violations: readonly CssStructureViolation[]): string;
declare function runCssStructureCheck(root?: string, options?: CssStructureOptions): number;

export {
	ALL_CSS_STRUCTURE_RULES,
	DEFAULT_CSS_STRUCTURE_RULES,
	checkCssStructure,
	checkFileStructure,
	formatCssStructureViolations,
	runCssStructureCheck,
};
