/// <reference path="../types/index.d.ts" />

declare function collectAssetVersionViolations(options?: AssetVersionTestsOptions): AssetVersionSuite[];
declare function registerAssetVersionTests(options?: AssetVersionTestsOptions): void;

export { collectAssetVersionViolations, registerAssetVersionTests };
