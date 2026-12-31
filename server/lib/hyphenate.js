/// <reference path="../../types/index.d.ts" />

import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SOFT_HYPHEN_REGEXP = /\u00AD/gu;

/** @type {import('hyphen/ru/index.js').Hyphenator | null} */
let runRu = null;

/**
 * Переносы ставятся во весь переданный HTML, включая служебные регионы: `hyphens: none`
 * разрыва по U+00AD не отменяет — мягкий перенос считается ручной точкой разрыва и работает
 * при любом значении свойства. Поэтому список исключаемых регионов передаёт вызывающая сторона:
 * только она знает, какая разметка у неё шапка, навигация и строка копирайта.
 * @param {string} [text]
 * @param {{ skipRegions?: RegExp[] }} [options] регионы, из которых переносы вырезаются
 * @returns {Promise<string>}
 */
async function hyphenateRu(text = '', { skipRegions = [] } = {}) {
	if (!runRu) {
		runRu = await loadHyphenRu();
	}

	const hyphenated = await runRu(text);

	return skipRegions.length === 0 ? hyphenated : stripSoftHyphens(hyphenated, skipRegions);
}

/** @returns {Promise<import('hyphen/ru/index.js').Hyphenator>} */
async function loadHyphenRu() {
	try {
		return (await import('hyphen/ru/index.js')).default.hyphenate;
	} catch {
		const nested = path.join(process.cwd(), 'node_modules/site-core/node_modules/hyphen/ru/index.js');

		return (await import(pathToFileURL(nested).href)).default.hyphenate;
	}
}

/**
 * Снимает мягкие переносы внутри регионов, не трогая остальной HTML. Регулярки обязаны быть
 * с флагом `g`: `replaceAll` без него бросает, а частичная замена оставила бы переносы в
 * совпадениях после первого.
 * @param {string} html
 * @param {RegExp[]} [regions]
 * @returns {string}
 */
function stripSoftHyphens(html, regions = []) {
	return regions.reduce(
		(text, region) => text.replaceAll(region, (block) => block.replaceAll(SOFT_HYPHEN_REGEXP, '')),
		html,
	);
}

export { hyphenateRu, stripSoftHyphens };
