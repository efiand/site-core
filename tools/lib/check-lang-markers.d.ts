/// <reference path="../types/index.d.ts" />

/** Правила, записанные в `agents/code-style.md` (§Шаблонные литералы разметки). */
declare const ALL_LANG_MARKER_RULES: readonly string[];
declare const DEFAULT_LANG_MARKER_RULES: readonly string[];

declare function checkFileMarkers(params: {
	filePath: string;
	rules?: readonly string[];
	source: string;
}): LangMarkerViolation[];
declare function checkLangMarkers(root?: string, options?: LangMarkerOptions): LangMarkerViolation[];
declare function formatLangMarkerViolations(violations: readonly LangMarkerViolation[]): string;
declare function runLangMarkerCheck(root?: string, options?: LangMarkerOptions): number;
declare function scanSourceBlocks(source: string): SourceBlock[];

export {
	ALL_LANG_MARKER_RULES,
	DEFAULT_LANG_MARKER_RULES,
	checkFileMarkers,
	checkLangMarkers,
	formatLangMarkerViolations,
	runLangMarkerCheck,
	scanSourceBlocks,
};
