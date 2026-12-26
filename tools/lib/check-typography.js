/// <reference path="../../types/index.d.ts" />

import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import Typograf from 'typograf';

// Типографическая проверка текстов хоста: typograf (зависимость core, тот же набор
// правил, что у prepareText) срабатывает на «висячие» союзы и предлоги без
// неразрывного пробела, дефисы, кавычки. Проверяются string-литералы `app/**/*.js`
// (включая вложенные в `${…}`); template-литералы, начинающиеся с `<`, разбираются
// как HTML — проверяется только текст узлов; интерполяции `${…}` вырезаются до
// сравнения (их содержимое проверяется как отдельный литерал). Пробелы/переносы
// нормализуются до сравнения: typograf сам триммит строки и плодит табы в пробелы,
// это не типографика. Трим typograf снимает и неразрывный пробел (JS-\s включает
// U+00A0), поэтому обрамляющие NBSP падают симметрично — иначе склейка предлога с
// ссылкой (NBSP перед тегом) всегда считалась бы нарушением.
//
// Автофикс (`--write`) пишет в исходник только замены равной длины, позиция которых
// точно восстанавливается до символа в файле: неразрывный пробел вместо обычного,
// тире вместо дефиса, «…» вместо "...". Замены другой длины (вставка пробела в
// «Л.Н. Толстой», «20 %»), схлопнутные пробельные runs, текст, не совпадающий с
// исходным участком (HTML-сущности, починенная DOM разметка), и символы, способные
// сломать литерал (кавычки, обратный слэш, перенос строки), остаются в репорте на
// ручную правку.

const CYRILLIC = /[а-яА-ЯёЁ]/u;
const HTML_TAG = /<\/?[a-zA-Z!?][^>]*>/g;
const MARKUP_OR_ENTITY = /[<>&]/u;
const SKIP_DIRS = new Set(['.cursor', '.git', 'dist', 'node_modules', 'tmp']);
const TRIMMABLE = /[ \t\r\n\u00a0]/u;
const UNSAFE_REPLACEMENT = /[\\'"`\r\n]/u;
const WHITESPACE = /[ \t\r\n]/u;

// @ts-expect-error
const typograf = new Typograf({ locale: ['ru', 'en-US'] });

typograf.enableRule('common/nbsp/afterNumber');
typograf.disableRule('common/punctuation/quoteLink');

/** @type {(cwd: string, violations: TypographyViolation[]) => TypographyFixResult} */
function applyTypographyFixes(cwd, violations) {
	/** @type {Map<string, TypographyEdit[]>} */
	const editsByFile = new Map();

	for (const { edits, file } of violations) {
		if (edits.length > 0) {
			editsByFile.set(file, [...(editsByFile.get(file) ?? []), ...edits]);
		}
	}

	/** @type {string[]} */
	const files = [];
	let appliedEdits = 0;

	for (const [file, edits] of editsByFile) {
		const absolutePath = path.join(cwd, file);
		let source = readFileSync(absolutePath, 'utf8');
		const sortedEdits = [...edits].sort((left, right) => right.sourceIndex - left.sourceIndex);

		// Обратный порядок: offset'ы предыдущих правок не съезжают.
		for (const { from, sourceIndex, to } of sortedEdits) {
			if (source[sourceIndex] !== from) {
				continue;
			}

			source = `${source.slice(0, sourceIndex)}${to}${source.slice(sourceIndex + 1)}`;
			appliedEdits++;
		}

		writeFileSync(absolutePath, source);
		files.push(file);
	}

	return { appliedEdits, files };
}

/** @type {(fixed: string, offsets: number[], source: string, text: string) => TypographyEdit[]} */
function buildTypographyEdits(fixed, offsets, source, text) {
	// Разметка и сущности внутри проверяемого текста: замена может попасть в атрибут
	// или в `&nbsp;` — такие литералы только на ручную правку.
	if (MARKUP_OR_ENTITY.test(text)) {
		return [];
	}

	// Побуквенная замена равной длины — иначе позиции текста и исходника не сопоставить.
	if (fixed.length !== text.length) {
		return [];
	}

	/** @type {TypographyEdit[]} */
	const edits = [];

	for (let index = 0; index < text.length; index++) {
		const from = text[index];
		const to = fixed[index];

		if (from === to) {
			continue;
		}

		const sourceIndex = offsets[index];

		if (sourceIndex < 0 || source[sourceIndex] !== from || UNSAFE_REPLACEMENT.test(to)) {
			return [];
		}

		edits.push({ from, sourceIndex, to });
	}

	return edits;
}

/** @type {(cwd: string, dirRel?: string) => TypographyViolation[]} */
function checkTypography(cwd, dirRel = 'app') {
	/** @type {TypographyViolation[]} */
	const violations = [];

	for (const filePath of [...jsFiles(path.join(cwd, dirRel))].sort()) {
		violations.push(...checkTypographySource(path.relative(cwd, filePath), readFileSync(filePath, 'utf8')));
	}

	return violations;
}

/** @type {(filePath: string, source: string) => TypographyViolation[]} */
function checkTypographySource(filePath, source) {
	/** @type {TypographyViolation[]} */
	const violations = [];

	for (const { body, contentStart } of extractLiterals(source)) {
		const stripped = stripInterpolations(body, contentStart);

		if (!CYRILLIC.test(stripped.text)) {
			continue;
		}

		for (const unit of unitsOfLiteral(stripped)) {
			const { offsets, text } = normalizeWhitespaceUnit(unit);

			if (!CYRILLIC.test(text)) {
				continue;
			}

			const fixed = typograf.execute(text);

			if (fixed === text) {
				continue;
			}

			violations.push({
				edits: buildTypographyEdits(fixed, offsets, source, text),
				file: filePath,
				fixed,
				line: source.slice(0, contentStart).split('\n').length,
				text,
			});
		}
	}

	return violations;
}

/** @type {(text: string, fixed: string) => string} */
function describeDiff(text, fixed) {
	/** @type {(value: string) => string} */
	const preview = (value) => `…${visible(value.slice(0, 90))}…`;

	return `${preview(text)} → ${preview(fixed)}`;
}

/** @type {(source: string) => TypographyLiteral[]} */
function extractLiterals(source) {
	/** @type {TypographyLiteral[]} */
	const literals = [];

	/** @type {(from: number, inInterpolation: boolean) => number} */
	function scanCode(from, inInterpolation) {
		let depth = 0;
		let index = from;

		while (index < source.length) {
			const char = source[index];

			if (char === '/' && source[index + 1] === '/') {
				const newline = source.indexOf('\n', index);
				index = newline === -1 ? source.length : newline;
				continue;
			}

			if (char === '/' && source[index + 1] === '*') {
				const end = source.indexOf('*/', index + 2);
				index = end === -1 ? source.length : end + 2;
				continue;
			}

			if (char === "'" || char === '"') {
				const end = skipToString(index);
				literals.push({ body: source.slice(index + 1, end), contentStart: index + 1 });
				index = end + 1;
				continue;
			}

			if (char === '`') {
				index = scanTemplate(index);
				continue;
			}

			if (char === '{') {
				depth++;
			} else if (char === '}') {
				if (inInterpolation && depth === 0) {
					return index;
				}

				depth = Math.max(0, depth - 1);
			}

			index++;
		}

		return source.length;
	}

	/** @type {(start: number) => number} */
	function scanTemplate(start) {
		let index = start + 1;

		while (index < source.length) {
			const char = source[index];

			if (char === '\\') {
				index += 2;
				continue;
			}

			if (char === '`') {
				literals.push({ body: source.slice(start + 1, index), contentStart: start + 1 });

				return index + 1;
			}

			if (char === '$' && source[index + 1] === '{') {
				index = scanCode(index + 2, true) + 1;
				continue;
			}

			index++;
		}

		literals.push({ body: source.slice(start + 1), contentStart: start + 1 });

		return source.length;
	}

	/** @type {(start: number) => number} */
	function skipToString(start) {
		const quote = source[start];
		let index = start + 1;

		while (index < source.length) {
			if (source[index] === '\\') {
				index += 2;
				continue;
			}

			if (source[index] === quote) {
				return index;
			}

			index++;
		}

		return source.length;
	}

	scanCode(0, false);

	return literals;
}

/** @type {(violation: TypographyViolation) => string} */
function formatTypographyViolation({ edits, file, fixed, line, text }) {
	const relativePath = file.split(path.sep).join('/');

	return `${relativePath}:${line}: ${describeDiff(text, fixed)}${edits.length > 0 ? '' : ' — только вручную'}`;
}

/** @type {(text: string) => { end: number; start: number }[]} */
function htmlTextRanges(text) {
	/** @type {{ end: number; start: number }[]} */
	const ranges = [];
	/** @type {string | null} */
	let rawTag = null;
	let cursor = 0;

	for (const match of text.matchAll(HTML_TAG)) {
		const [tag] = match;
		const tagStart = match.index ?? 0;

		if (rawTag) {
			if (tag.startsWith(`</${rawTag}`)) {
				rawTag = null;
			}

			cursor = tagStart + tag.length;
			continue;
		}

		if (tagStart > cursor) {
			ranges.push({ end: tagStart, start: cursor });
		}

		cursor = tagStart + tag.length;

		const tagName = tag.match(/^<\/?([a-zA-Z]+)/u)?.[1]?.toLowerCase();

		if (tagName === 'script' || tagName === 'style') {
			rawTag = tagName;
		}
	}

	if (cursor < text.length) {
		ranges.push({ end: text.length, start: cursor });
	}

	return ranges;
}

/** @type {(dir: string) => Generator<string>} */
function* jsFiles(dir) {
	for (const entry of readdirSync(dir)) {
		const fullPath = path.join(dir, entry);

		if (statSync(fullPath).isDirectory()) {
			if (!SKIP_DIRS.has(entry)) {
				yield* jsFiles(fullPath);
			}
		} else if (entry.endsWith('.js')) {
			yield fullPath;
		}
	}
}

/** @type {(html: string) => string[]} */
function jsdomTextNodes(html) {
	const { document } = new JSDOM(`<!doctype html><body>${html}</body>`).window;
	const walker = document.createTreeWalker(document.body, 4);
	/** @type {string[]} */
	const texts = [];

	for (let node = walker.nextNode(); node; node = walker.nextNode()) {
		const parent = node.parentNode?.nodeName;

		if (parent === 'SCRIPT' || parent === 'STYLE') {
			continue;
		}

		const textNode = /** @type {Text} */ (node);

		if (textNode.data.trim() !== '') {
			texts.push(textNode.data);
		}
	}

	return texts;
}

/** @type {(unit: TypographyUnit) => TypographyUnit} */
function normalizeWhitespaceUnit({ offsets: unitOffsets, text: unitText }) {
	// Ведущий и замыкающий runs падают вместе с offset'ами: typograf.execute() триммит и
	// неразрывный пробел, поэтому он в TRIMMABLE — склейка перед тегом не нарушение.
	let start = 0;
	let end = unitText.length;

	while (start < end && TRIMMABLE.test(unitText[start])) {
		start++;
	}

	while (end > start && TRIMMABLE.test(unitText[end - 1])) {
		end--;
	}

	const offsets = unitOffsets.slice(start, end);
	const text = unitText.slice(start, end);
	/** @type {number[]} */
	const nextOffsets = [];
	let result = '';
	let index = 0;

	while (index < text.length) {
		if (!WHITESPACE.test(text[index])) {
			result += text[index];
			nextOffsets.push(offsets[index]);
			index++;
			continue;
		}

		let runEnd = index;

		while (runEnd < text.length && WHITESPACE.test(text[runEnd])) {
			runEnd++;
		}

		// Внутренний run схлопнут в один пробел (ведущий и замыкающий сняты тримом выше).
		// Run длиннее одного символа даёт неоднозначную позицию — offset -1.
		if (result.length > 0 && runEnd < text.length) {
			result += ' ';
			nextOffsets.push(runEnd - index === 1 ? offsets[index] : -1);
		}

		index = runEnd;
	}

	return { offsets: nextOffsets, text: result };
}

/** @type {(cwd: string, options?: { dirRel?: string; isWrite?: boolean }) => number} */
function runTypographyCheck(cwd, { dirRel = 'app', isWrite = false } = {}) {
	const dir = path.join(cwd, dirRel);

	// В site-core каталога app/ нет — проверка осмысленна только на хостах.
	if (!statSync(dir, { throwIfNoEntry: false })) {
		console.info(`Typography: ${dirRel}/ — нет каталога, пропуск.`);

		return 0;
	}

	let violations = checkTypography(cwd, dirRel);

	if (violations.length === 0) {
		console.info(`Typography: ${dirRel} — чисто.`);

		return 0;
	}

	if (isWrite) {
		const { appliedEdits, files } = applyTypographyFixes(cwd, violations);

		if (appliedEdits > 0) {
			console.info(`Typography: автофикс — замен: ${appliedEdits}, файлов: ${files.length}.`);
			violations = checkTypography(cwd, dirRel);

			if (violations.length === 0) {
				console.info(`Typography: ${dirRel} — чисто.`);

				return 0;
			}
		}
	}

	console.error(`Typography: ${dirRel} — нарушений: ${violations.length}`);

	for (const violation of violations) {
		console.error(`  ${formatTypographyViolation(violation)}`);
	}

	console.error(
		isWrite
			? 'Оставшееся исправь вручную — typograf-замены, меняющие длину, и текст с интерполяциями/сущностями.'
			: 'Исправь неразрывные пробелы (⍽) и прочие замены — typograf-правила locale ru; автофикс: npm run lint:fix.',
	);

	return 1;
}

/** @type {(text: string, from: number) => number} */
function skipQuoted(text, from) {
	const quote = text[from];
	let index = from + 1;

	while (index < text.length) {
		if (text[index] === '\\') {
			index += 2;
			continue;
		}

		if (text[index] === quote) {
			return index;
		}

		index++;
	}

	return text.length;
}

/** @type {(body: string, baseIndex: number) => TypographyUnit} */
function stripInterpolations(body, baseIndex) {
	/** @type {number[]} */
	const offsets = [];
	let result = '';
	let index = 0;

	while (index < body.length) {
		const char = body[index];

		if (char === '\\') {
			result += body.slice(index, index + 2);
			offsets.push(baseIndex + index, baseIndex + index + 1);
			index += 2;
			continue;
		}

		if (char === '$' && body[index + 1] === '{') {
			let depth = 1;
			index += 2;

			while (index < body.length && depth > 0) {
				const inner = body[index];

				if (inner === "'") {
					index = skipQuoted(body, index) + 1;
					continue;
				}

				if (inner === '"') {
					index = skipQuoted(body, index) + 1;
					continue;
				}

				if (inner === '{') {
					depth++;
				} else if (inner === '}') {
					depth--;
				}

				index++;
			}

			continue;
		}

		result += char;
		offsets.push(baseIndex + index);
		index++;
	}

	return { offsets, text: result };
}

/** @type {(unit: TypographyUnit) => TypographyUnit[]} */
function unitsOfHtmlLiteral({ offsets, text }) {
	const ranges = htmlTextRanges(text);
	/** @type {Set<number>} */
	const usedRanges = new Set();
	/** @type {TypographyUnit[]} */
	const units = [];

	for (const nodeText of jsdomTextNodes(text)) {
		const rangeIndex = ranges.findIndex(
			({ end, start }, index) => !usedRanges.has(index) && text.slice(start, end) === nodeText,
		);

		if (rangeIndex === -1) {
			// DOM расшифровал сущности или переставил узлы — позицию не восстановить.
			units.push({ offsets: nodeText.split('').map(() => -1), text: nodeText });
			continue;
		}

		usedRanges.add(rangeIndex);

		const { end, start } = ranges[rangeIndex];

		units.push({ offsets: offsets.slice(start, end), text: nodeText });
	}

	return units;
}

/** @type {(unit: TypographyUnit) => TypographyUnit[]} */
function unitsOfLiteral(unit) {
	if (!unit.text.trimStart().startsWith('<')) {
		return [unit];
	}

	return unitsOfHtmlLiteral(unit);
}

/** @type {(text: string) => string} */
function visible(text) {
	return text.replaceAll('\u00a0', '⍽').replaceAll('\n', '⏎');
}

export { applyTypographyFixes, checkTypography, runTypographyCheck };
