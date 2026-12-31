/// <reference path="../types/index.d.ts" />

declare function collectCssStructureViolations(options?: CssStructureTestsOptions): CssStructureSuite[];
declare function registerCssStructureTests(options?: CssStructureTestsOptions): void;

export { collectCssStructureViolations, registerCssStructureTests };
