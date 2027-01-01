/// <reference path="../../types/index.d.ts" />

declare const SITE_CORE_PACKAGE_NAME: string;

declare function getSiteCoreDependency(packageJson: { dependencies?: Record<string, string> }): string | undefined;

declare function parseSiteCoreGitPin(specifier: string): SiteCoreGitPin | null;

export { SITE_CORE_PACKAGE_NAME, getSiteCoreDependency, parseSiteCoreGitPin };
