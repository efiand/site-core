#!/usr/bin/env node

import { readFileSync, readdirSync, statSync } from 'node:fs';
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
// это не типографика.

// @ts-expect-error
const typograf = new Typograf({ locale: ['ru', 'en-US'] });

typograf.enableRule('common/nbsp/afterNumber');
typograf.disableRule('common/punctuation/quoteLink');

const skipDirs = new Set(['node_modules', 'dist', 'tmp', '.git', '.cursor']);

/** @type {(text: string, fixed: string) => string} */
function describeDiff(text, fixed) {
	/** @type {(value: string) => string} */
	const preview = (value) => `…${visible(value.slice(0, 90))}…`;

	return `${preview(text)} → ${preview(fixed)}`;
}

/** @type {(source: string) => { body: string; index: number }[]} */
function extractLiterals(source) {
	/** @type {{ body: string; index: number }[]} */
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
				literals.push({ body: source.slice(index + 1, end), index });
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
				literals.push({ body: source.slice(start + 1, index), index: start });

				return index + 1;
			}

			if (char === '$' && source[index + 1] === '{') {
				index = scanCode(index + 2, true) + 1;
				continue;
			}

			index++;
		}

		literals.push({ body: source.slice(start + 1), index: start });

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

/** @type {(dir: string) => Generator<string>} */
function* jsFiles(dir) {
	for (const entry of readdirSync(dir)) {
		const fullPath = path.join(dir, entry);

		if (statSync(fullPath).isDirectory()) {
			if (!skipDirs.has(entry)) {
				yield* jsFiles(fullPath);
			}
		} else if (entry.endsWith('.js')) {
			yield fullPath;
		}
	}
}

/** @type {(text: string) => string} */
function normalizeWhitespace(text) {
	return text.replace(/[ \t\r\n]+/g, ' ').trim();
}

/** @type {(cwd: string, dirRel?: string) => number} */
function runTypographyCheck(cwd, dirRel = 'app') {
	const dir = path.join(cwd, dirRel);

	// В site-core каталога app/ нет — проверка осмысленна только на хостах.
	if (!statSync(dir, { throwIfNoEntry: false })) {
		console.info(`Typography: ${dirRel}/ — нет каталога, пропуск.`);

		return 0;
	}

	const violations = [];

	for (const file of jsFiles(dir)) {
		const source = readFileSync(file, 'utf8');

		for (const { body, index } of extractLiterals(source)) {
			const plain = stripInterpolations(body);

			if (!/[а-яА-ЯёЁ]/u.test(plain)) {
				continue;
			}

			for (const text of textsOfLiteral(plain)) {
				const normalized = normalizeWhitespace(text);

				if (!/[а-яА-ЯёЁ]/u.test(normalized)) {
					continue;
				}

				const fixed = typograf.execute(normalized);

				if (fixed !== normalized) {
					const line = source.slice(0, index).split('\n').length;

					violations.push(`${path.relative(cwd, file)}:${line}: ${describeDiff(normalized, fixed)}`);
				}
			}
		}
	}

	if (violations.length === 0) {
		console.info(`Typography: ${dirRel} — чисто.`);

		return 0;
	}

	console.error(`Typography: ${violations.length} нарушений в ${dirRel}:`);

	for (const violation of violations) {
		console.error(`  ${violation}`);
	}

	console.error('Исправь неразрывные пробелы (⍽) и прочие замены вручную — typograf-правила locale ru.');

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

/** @type {(body: string) => string} */
function stripInterpolations(body) {
	let result = '';
	let index = 0;

	while (index < body.length) {
		const char = body[index];

		if (char === '\\') {
			result += body.slice(index, index + 2);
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
		index++;
	}

	return result;
}

/** @type {(body: string) => string[]} */
function textsOfLiteral(body) {
	if (!body.trimStart().startsWith('<')) {
		return [body];
	}

	// HTML-шаблон: только текстовые узлы, без script/style.
	const { document } = new JSDOM(`<!doctype html><body>${body}</body>`).window;
	const walker = document.createTreeWalker(document.body, 4);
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

/** @type {(text: string) => string} */
function visible(text) {
	return text.replaceAll('\u00a0', '⍽').replaceAll('\n', '⏎');
}

const exitCode = runTypographyCheck(process.cwd());

process.exit(exitCode);
