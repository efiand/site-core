/// <reference path="../types/index.d.ts" />

declare function assertNoLintViolations(violations: LintViolation[], message: string): void;
declare function formatLintViolations(violations: LintViolation[]): string[];

export { assertNoLintViolations, formatLintViolations };
