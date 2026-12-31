import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { hyphenateRu, stripSoftHyphens } from '#core/server/lib/hyphenate.js';

const COPYRIGHT_REGEXP = /<p class="layout__copyright">[\s\S]*?<\/p>/gu;
const HEADING_REGEXP = /<h2>[\s\S]*?<\/h2>/gu;
const NAV_REGEXP = /<nav[\s\S]*?<\/nav>/gu;

describe('Сервер/hyphenate', () => {
	test('Вставляет мягкие переносы в русские слова', async () => {
		const result = await hyphenateRu('перенос');

		assert.match(result, /\u00AD/);
	});

	test('Не меняет HTML-теги', async () => {
		const html = '<p class="content">перенос</p>';
		const result = await hyphenateRu(html);

		assert.match(result, /^<p class="content">/);
		assert.match(result, /<\/p>$/);
	});

	test('Возвращает пустую строку для пустого ввода', async () => {
		assert.strictEqual(await hyphenateRu(''), '');
	});

	test('Вырезает переносы в переданных регионах', async () => {
		const html = /* html */ `<nav class="layout__nav">Перестройка перебранка</nav>
<p class="layout__copyright">Разработка сайта, перестройка</p>
<h2>Необыкновенное превращение обыкновенной вещи</h2>`;
		/** @param {string} text @param {RegExp} region @returns {number} */
		const countSoftHyphensIn = (text, region) => (text.match(region)?.join('').split('\u00AD').length ?? 1) - 1;
		const plain = await hyphenateRu(html);

		// Регион найден и в нём есть переносы: иначе проверка проходила бы на пустом месте.
		assert.ok(countSoftHyphensIn(plain, NAV_REGEXP) > 0);
		assert.ok(countSoftHyphensIn(plain, COPYRIGHT_REGEXP) > 0);

		const result = await hyphenateRu(html, { skipRegions: [NAV_REGEXP, COPYRIGHT_REGEXP] });

		assert.equal(countSoftHyphensIn(result, NAV_REGEXP), 0);
		assert.equal(countSoftHyphensIn(result, COPYRIGHT_REGEXP), 0);
		// Остальной HTML переносится: исключение действует на перечисленные регионы, а не на страницу.
		assert.ok(countSoftHyphensIn(result, HEADING_REGEXP) > 0);
	});

	test('Не меняет выдачу при пустом списке регионов', async () => {
		const html = /* html */ `<p class="layout__copyright">Разработка сайта</p>`;
		const result = await hyphenateRu(html);

		assert.match(result, /\u00AD/u);
		assert.strictEqual(await hyphenateRu(html, { skipRegions: [] }), result);
	});

	test('Снимает переносы в нескольких регионах готового HTML', () => {
		const marked = /* html */ `<nav>раз\u00ADра\u00ADботка</nav>
<p class="layout__copyright">раз\u00ADра\u00ADботка</p>`;

		assert.strictEqual(
			stripSoftHyphens(marked, [NAV_REGEXP, COPYRIGHT_REGEXP]),
			/* html */ `<nav>разработка</nav>
<p class="layout__copyright">разработка</p>`,
		);
		assert.strictEqual(stripSoftHyphens(marked), marked);
	});

	test('Требует у региона глобальный флаг', () => {
		assert.throws(() => stripSoftHyphens('<nav>раз\u00ADработка</nav>', [/<nav>[\s\S]*?<\/nav>/u]), TypeError);
	});
});
