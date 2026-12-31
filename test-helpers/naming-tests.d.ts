/// <reference path="../types/index.d.ts" />

declare function collectNamingViolations(options?: NamingTestsOptions): NamingSuite[];
declare function registerNamingTests(options?: NamingTestsOptions): void;

export { collectNamingViolations, registerNamingTests };
