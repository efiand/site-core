/// <reference path="../../types/index.d.ts" />

declare function normalizeDatetime(value: SiteDatetimeInput): string;
declare function truncateDatetime(value: SiteDatetimeInput, precision?: SiteDatePrecision): string;

export { normalizeDatetime, truncateDatetime };
