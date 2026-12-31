/// <reference path="../types/index.d.ts" />

/** Связи «ключ реестра → glob'ы файлов» по умолчанию — те же, что в § «Кеш-бастинг (хосты)». */
declare const DEFAULT_LINKS: Record<string, string[]>;
declare const DEFAULT_REGISTRY_FILE: string;

declare function checkAssetVersion(root?: string, options?: AssetVersionOptions): AssetVersionViolation[];
declare function collectChangedFiles(root: string): string[] | null;
declare function formatAssetVersionViolations(violations: AssetVersionViolation[]): string;
declare function parseVersionRegistry(source: string): Array<{ line: number; name: string; value: number }>;
declare function readCommittedRegistry(root: string, file: string): Record<string, number> | null;
declare function readVersionRegistry(
	root?: string,
	file?: string,
): Array<{ line: number; name: string; value: number }>;
declare function runAssetVersionCheck(root?: string, options?: AssetVersionOptions): number;

export {
	DEFAULT_LINKS,
	DEFAULT_REGISTRY_FILE,
	checkAssetVersion,
	collectChangedFiles,
	formatAssetVersionViolations,
	parseVersionRegistry,
	readCommittedRegistry,
	readVersionRegistry,
	runAssetVersionCheck,
};
