import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import { applyTypographyFixes, checkTypography, runTypographyCheck } from '../../tools/lib/check-typography.js';

const HTML_REL_PATH = ['app', 'common', 'data', 'text.html'].join(path.sep);
const NBSP = '\u00a0';
const REL_PATH = ['app', 'common', 'text.js'].join(path.sep);

/** @type {(body: string) => string} */
function createHtmlHostRoot(body) {
	const hostRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-typography-html-'));
	const filePath = path.join(hostRoot, HTML_REL_PATH);

	fs.mkdirSync(path.dirname(filePath), { recursive: true });
	fs.writeFileSync(filePath, body);

	return hostRoot;
}

/** @type {(body: string) => string} */
function createJsHostRoot(body) {
	const hostRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-typography-'));
	const filePath = path.join(hostRoot, REL_PATH);

	fs.mkdirSync(path.dirname(filePath), { recursive: true });
	fs.writeFileSync(filePath, body);

	return hostRoot;
}

describe('Инструменты/check-typography', () => {
	test('checkTypography находит висячий союз и готовит замену на неразрывный пробел', () => {
		const hostRoot = createJsHostRoot(/* js */ `export const TEXT = 'Купить стол и стул';\n`);

		try {
			const [violation] = checkTypography(hostRoot);

			assert.equal(violation?.file, REL_PATH);
			assert.equal(violation?.fixed.includes(NBSP), true);
			assert.equal(violation?.edits.length, 1);
			assert.equal(violation?.edits[0]?.from, ' ');
			assert.equal(violation?.edits[0]?.to, NBSP);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('applyTypographyFixes пишет неразрывный пробел в текстовый узел разметки', () => {
		const hostRoot = createJsHostRoot(
			/* js */ `export const TEMPLATE = /* html */ \`<p>
	Купить стол и стул
</p>\`;
`,
		);

		try {
			const filePath = path.join(hostRoot, REL_PATH);
			const result = applyTypographyFixes(hostRoot, checkTypography(hostRoot));

			assert.deepEqual(result.files, [REL_PATH]);
			assert.equal(result.appliedEdits, 1);
			assert.equal(fs.readFileSync(filePath, 'utf8').includes(`Купить стол и${NBSP}стул`), true);
			assert.equal(checkTypography(hostRoot).length, 0);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('checkTypography не готовит правку, если замена меняет длину', () => {
		const hostRoot = createJsHostRoot(/* js */ `export const AUTHOR = 'Л.Н. Толстой';\n`);

		try {
			const [violation] = checkTypography(hostRoot);

			assert.equal(violation?.text, 'Л.Н. Толстой');
			assert.deepEqual(violation?.edits, []);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('checkTypography не готовит правку в тексте с HTML-сущностью', () => {
		const hostRoot = createJsHostRoot(
			/* js */ `export const TEMPLATE = /* html */ \`<p>Купить стол&nbsp;и стул</p>\`;
`,
		);

		try {
			const filePath = path.join(hostRoot, REL_PATH);
			const beforeSource = fs.readFileSync(filePath, 'utf8');
			const violations = checkTypography(hostRoot);

			assert.equal(violations.length, 1);
			assert.deepEqual(violations[0]?.edits, []);
			assert.equal(applyTypographyFixes(hostRoot, violations).appliedEdits, 0);
			assert.equal(fs.readFileSync(filePath, 'utf8'), beforeSource);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('checkTypography не считает нарушением неразрывный пробел на границе литерала', () => {
		const hostRoot = createJsHostRoot(
			/* js */ `export const PREAMBLE = 'Нажимая на${NBSP}кнопку, вы${NBSP}соглашаетесь с${NBSP}';\n`,
		);

		try {
			assert.deepEqual(checkTypography(hostRoot), []);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('checkTypography не считает нарушением склейку вокруг тега в разметке', () => {
		const hostRoot = createJsHostRoot(
			/* js */ `export const TEMPLATE = /* html */ \`<p>
	Нажимая на${NBSP}кнопку, вы${NBSP}соглашаетесь с${NBSP}<a href="/privacy">Политикой</a>${NBSP}обработки данных
</p>\`;
`,
		);

		try {
			assert.deepEqual(checkTypography(hostRoot), []);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('checkTypography находит висячий союз в html-файле контента', () => {
		const line = '<p>Купить стол и стул</p>';
		const hostRoot = createHtmlHostRoot(/* html */ `${line}
`);

		try {
			const [violation] = checkTypography(hostRoot);

			assert.equal(violation?.file, HTML_REL_PATH);
			assert.equal(violation?.line, 1);
			assert.equal(violation?.text, 'Купить стол и стул');
			// Склеивается союз с следующим словом: позиция считается прямо по файлу, вне тега.
			assert.deepEqual(violation?.edits, [{ from: ' ', sourceIndex: line.lastIndexOf(' '), to: NBSP }]);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('checkTypography разбирает html-файл контента построчно', () => {
		const hostRoot = createHtmlHostRoot(/* html */ `<p>
	Купить стол и стул
	Полить сад и огород
</p>
`);

		try {
			const violations = checkTypography(hostRoot);

			// Перенос стиха — граница: склейка ищется внутри строки, а не через перевод строки.
			assert.deepEqual(
				violations.map(({ line }) => line),
				[2, 3],
			);
			assert.deepEqual(
				violations.map(({ edits }) => edits.length),
				[1, 1],
			);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('checkTypography считает &nbsp; html-файла неразрывным пробелом', () => {
		const hostRoot = createHtmlHostRoot(/* html */ `<p>Купить стол и&nbsp;стул</p>
`);

		try {
			assert.deepEqual(checkTypography(hostRoot), []);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('checkTypography не проверяет текст в script и style html-файла', () => {
		const hostRoot = createHtmlHostRoot(/* html */ `<script>
	var TEXT = 'Купить стол и стул';
</script>
<style>
	/* Купить стол и стул */
</style>
<p>Купить стол и&nbsp;стул</p>
`);

		try {
			assert.deepEqual(checkTypography(hostRoot), []);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('checkTypography правит кавычку в html-файле: литерала, которому она мешает, там нет', () => {
		const hostRoot = createHtmlHostRoot(/* html */ `<p>Купить "стол" и стул</p>
`);

		try {
			const filePath = path.join(hostRoot, HTML_REL_PATH);
			const violations = checkTypography(hostRoot);

			assert.equal(violations.length, 1);
			assert.equal(violations[0]?.fixed, `Купить «стол» и${NBSP}стул`);
			assert.equal(applyTypographyFixes(hostRoot, violations).appliedEdits, 3);
			assert.equal(
				fs.readFileSync(filePath, 'utf8'),
				/* html */ `<p>Купить «стол» и${NBSP}стул</p>
`,
			);
			assert.deepEqual(checkTypography(hostRoot), []);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('checkTypography не готовит правку замены другой длины в html-файле контента', () => {
		const hostRoot = createHtmlHostRoot(/* html */ `<p>На нервной почве пишутся стихи...</p>
`);

		try {
			const filePath = path.join(hostRoot, HTML_REL_PATH);
			const beforeSource = fs.readFileSync(filePath, 'utf8');
			const violations = checkTypography(hostRoot);
			const [violation] = violations;

			assert.equal(violation?.fixed, `На${NBSP}нервной почве пишутся стихи…`);
			assert.deepEqual(violation?.edits, []);
			assert.equal(applyTypographyFixes(hostRoot, violations).appliedEdits, 0);
			assert.equal(fs.readFileSync(filePath, 'utf8'), beforeSource);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('runTypographyCheck пропускает репозиторий без каталога app/', () => {
		const hostRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-typography-empty-'));

		try {
			assert.equal(runTypographyCheck(hostRoot, { isWrite: true }), 0);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('runTypographyCheck без isWrite не трогает файл, с isWrite — фиксирует безопасное', () => {
		const hostRoot = createJsHostRoot(
			/* js */ `export const TEXT = 'Купить стол и стул';
export const AUTHOR = 'Л.Н. Толстой';
`,
		);

		try {
			const filePath = path.join(hostRoot, REL_PATH);

			assert.equal(runTypographyCheck(hostRoot), 1);
			assert.equal(fs.readFileSync(filePath, 'utf8').includes(NBSP), false);
			assert.equal(runTypographyCheck(hostRoot, { isWrite: true }), 1);
			assert.equal(fs.readFileSync(filePath, 'utf8').includes(`стол и${NBSP}стул`), true);
			// Повторный проход: безопасное уже зафиксировано, остаётся только ручное.
			assert.equal(runTypographyCheck(hostRoot, { isWrite: true }), 1);
			assert.equal(applyTypographyFixes(hostRoot, checkTypography(hostRoot)).appliedEdits, 0);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('checkTypography находит висячий союз после литерала с кавычкой в классе символов', () => {
		// Сканер литералов разбирал файл без учёта регулярных выражений: `/['"]/gu` открывал
		// строку на кавычке из класса символов, и весь код ниже пропадал из проверки.
		const hostRoot = createJsHostRoot(/* js */ `const QUOTE_REGEXP = /['"]/gu;
export const TEXT = 'Купить стол и стул';
`);

		try {
			const violations = checkTypography(hostRoot);

			assert.equal(violations.length, 1);
			assert.equal(violations[0]?.file, REL_PATH);
			assert.equal(violations[0]?.text, 'Купить стол и стул');
			assert.equal(violations[0]?.edits[0]?.to, NBSP);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('checkTypography не читает тело литерала внутри интерполяции как текст', () => {
		// Фантомная строка внутри `${…}` сдвигала границу шаблона: в отчёт попадал обрывок
		// вроде `)} и стул\`;` — синтаксис, а не текст читателя.
		const hostRoot =
			createJsHostRoot(/* js */ `export const TEXT = \`Купить стол \${value.replace(/['"]/gu, '')} и стул\`;
`);

		try {
			assert.deepEqual(checkTypography(hostRoot), []);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('checkTypography не ищет типографику на границе интерполяции', () => {
		// Вырезанная `${…}` склеивала текст по обе стороны: отчёт читал пробел перед
		// знаком препинания там, где между ними стоит значение.
		const hostRoot = createJsHostRoot(
			/* js */ `export const TEMPLATE = /* html */ \`<b>Ошибка обновления раздела \${id}:</b> \${e}\`;
export const TITLE = \`Раздел \${id}.\`;
`,
		);

		try {
			assert.deepEqual(checkTypography(hostRoot), []);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('checkTypography клеит короткий союз через интерполяцию в настоящем пробеле', () => {
		// Заполнитель держит границу слова, поэтому правка приходит на пробел перед `${`, а не
		// на несуществующий пробел между `${…}` и следующим словом (там edits были пусты).
		const source = /* js */ `export const TEXT = \`Купить стол \${x} и \${y} стул\`;
`;
		const hostRoot = createJsHostRoot(source);

		try {
			const filePath = path.join(hostRoot, REL_PATH);
			const violations = checkTypography(hostRoot);

			assert.equal(violations.length, 1);
			// biome-ignore lint/suspicious/noTemplateCurlyInString: фикстура, интерполяция внутри проверяемого кода
			assert.deepEqual(violations[0]?.edits, [{ from: ' ', sourceIndex: source.indexOf(' ${y}'), to: NBSP }]);
			assert.equal(applyTypographyFixes(hostRoot, violations).appliedEdits, 1);
			// biome-ignore lint/suspicious/noTemplateCurlyInString: фикстура, интерполяция внутри проверяемого кода
			assert.equal(fs.readFileSync(filePath, 'utf8'), source.replace(' и ${y}', ` и${NBSP}\${y}`));
			assert.deepEqual(checkTypography(hostRoot), []);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});
});
