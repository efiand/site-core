/// <reference path="../types/index.d.ts" />

/** Литерал целиком от `/` до флагов: им пользуётся сканер, который читает содержимое строк
 * и должен уметь пропустить регулярный литерал, не спутав его с делением. */
declare const REGEXP_BODY_REGEXP: RegExp;

/** @param {string} before @returns {boolean} */
declare function isRegexpPosition(before: string): boolean;

/** @param {string} source @param {MaskLiteralsOptions} [options] @returns {string} */
declare function maskLiterals(source: string, options?: MaskLiteralsOptions): string;

export { REGEXP_BODY_REGEXP, isRegexpPosition, maskLiterals };
