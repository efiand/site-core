/// <reference path="../../types/index.d.ts" />

/**
 * Разбор исходника на код и не-код для проверок, которые читают файл посимвольно.
 *
 * У гейтов нет AST: они считают фигурные скобки и ищут объявления строками. Такой сканер
 * слеп там, где литерал ломает его состояние, — непарная кавычка внутри
 * `/class="([^"]*)"/u` открывает строку до следующей кавычки, `{` внутри `/[{}]/u` сдвигает
 * глубину, и код ниже становится невидим: проверка проходит вакуумно. Поэтому все, кто
 * считает скобки и границы блоков, читают текст после `maskLiterals`, а не сырой исходник.
 *
 * Маска сохраняет длину и переводы строк: смещения, найденные в погашенном тексте,
 * читаются в исходнике, и номера строк отчёта не уезжают.
 */

/**
 * Блочный комментарий от открывающей пары до закрывающей: гасится целиком, но переводы
 * строк в нём остаются, чтобы номера строк отчёта совпадали с исходником.
 */
const BLOCK_COMMENT_BODY_REGEXP = /^\/\*[\s\S]*?(?:\*\/|$)/u;

/**
 * Строка комментария от `//` до конца строки: гасится целиком.
 */
const LINE_COMMENT_BODY_REGEXP = /^\/\/[^\n]*/u;

/**
 * Точки, где могут начаться комментарий, строка или регулярный литерал: остальной текст
 * `maskLiterals` копирует как код.
 */
const LITERAL_START_REGEXP = /['"`/]/gu;

/**
 * Кавычка и её содержимое: `'…'` и `"…"` обрываются переводом строки — многострочных
 * одинарных строк в языке нет, и случайная кавычка не должна глушить файл дальше.
 */
const QUOTED_BODY_REGEXP = /^(['"])(?:\\[\s\S]|(?!\1)[^\\\n])*(?:\1)?/u;

/**
 * Регулярный литерал целиком: класс `[...]` и escape держат `/` внутри тела, поэтому
 * закрывающим считается первый неэкранированный слэш вне класса.
 */
const REGEXP_BODY_REGEXP = /^\/(?:\\.|\[[^\]]*\]|[^/\\\n])*\/[dgimsuvy]*/u;

/**
 * Ключевые слова, после которых `/` начинает регулярный литерал: там ожидается значение,
 * а не деление (`return /x/u.test(строка)`).
 */
const REGEXP_PRECEDING_KEYWORD_REGEXP = /(?:case|delete|do|else|in|instanceof|new|of|return|typeof|void|yield)\s+$/u;

/**
 * Граница значения перед `/`: после неё стоит литерал, а деление — после операнда.
 * Перевод строки между `=` и литералом форматтер оставляет, поэтому `\s` обязателен.
 */
const REGEXP_VALUE_BOUNDARY_REGEXP = /[([,=:[!&|?{};+\-*%<>~^]\s*$/u;

/**
 * Шаблонный литерал: гасится до закрывающей кавычки, в том числе через переводы строк —
 * объявление внутри шаблона (исходник сервис-воркера, фикстура теста) кодом модуля не является.
 */
const TEMPLATE_BODY_REGEXP = /^`(?:\\[\s\S]|[^`\\])*`?/u;

/** `/` после границы значения начинает регулярный литерал, а после операнда — это деление.
 * @param {string} before текст кода перед слэшем @returns {boolean} */
function isRegexpPosition(before) {
	return REGEXP_VALUE_BOUNDARY_REGEXP.test(before) || REGEXP_PRECEDING_KEYWORD_REGEXP.test(before);
}

/**
 * Найденный блок гасится: `blank` — целиком (комментарий), `quotes` — содержимое при целых
 * кавычках (строка и шаблон: по кавычке значение читается строковым), `copy` — как есть
 * (регулярный литерал: его тело держит кавычки, и гасить их как строку нельзя). Переводы
 * строк сохраняются во всех режимах, длина текста не меняется.
 * @param {RegExp} bodyRegexp @param {string} source @param {number} start @param {string} mode
 * @returns {{ end: number, text: string }} */
function maskBlock(bodyRegexp, source, start, mode) {
	const match = bodyRegexp.exec(source.slice(start));

	if (!match) {
		return { end: start + 1, text: source[start] };
	}

	const [block] = match;

	if (mode === 'copy') {
		return { end: start + block.length, text: block };
	}

	const blanked = block.replace(/[^\n]/gu, ' ');

	if (mode === 'blank') {
		return { end: start + block.length, text: blanked };
	}

	return {
		end: start + block.length,
		text: block.length > 1 ? `${block[0]}${blanked.slice(1, -1)}${block.at(-1)}` : block,
	};
}

/**
 * Не-код вытесняется пробелами: комментарии, содержимое строк и шаблонных литералов. Без
 * этого проверка читала бы объявления внутри шаблонов — исходник сервис-воркера и фикстуры
 * тестов — как код модуля. Кавычки остаются на месте, переводы строк сохраняются, поэтому
 * номера и колонки не уезжают. Регулярный литерал по умолчанию копируется: проверка имён
 * читает значение; сканеру порядка значений не нужно, и литерал с кавычкой внутри класса
 * символов (`/class="([^"]*)"/u`) он гасит вместе с остальным не-кодом.
 * @param {string} source
 * @param {MaskLiteralsOptions} [options] @returns {string} */
function maskLiterals(source, { blankRegexps = false } = {}) {
	/** @type {string[]} */
	const chunks = [];
	let cursor = 0;

	for (const match of source.matchAll(LITERAL_START_REGEXP)) {
		const start = match.index ?? 0;

		// Совпадение внутри уже погашенного блока токеном кода не бывает.
		if (start < cursor) {
			continue;
		}

		const code = source.slice(cursor, start);
		const character = source[start];
		const following = source[start + 1];
		/** @type {{ end: number, text: string }} */
		let block;

		if (character === '/' && following === '/') {
			block = maskBlock(LINE_COMMENT_BODY_REGEXP, source, start, 'blank');
		} else if (character === '/' && following === '*') {
			block = maskBlock(BLOCK_COMMENT_BODY_REGEXP, source, start, 'blank');
		} else if (character === '/' && isRegexpPosition(code)) {
			block = maskBlock(REGEXP_BODY_REGEXP, source, start, blankRegexps ? 'blank' : 'copy');
		} else if (character === '`') {
			block = maskBlock(TEMPLATE_BODY_REGEXP, source, start, 'quotes');
		} else if (character === '"' || character === "'") {
			block = maskBlock(QUOTED_BODY_REGEXP, source, start, 'quotes');
		} else {
			block = { end: start + 1, text: character };
		}

		chunks.push(code, block.text);
		cursor = block.end;
	}

	chunks.push(source.slice(cursor));

	return chunks.join('');
}

export { REGEXP_BODY_REGEXP, isRegexpPosition, maskLiterals };
