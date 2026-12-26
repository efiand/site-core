import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import { applyTypographyFixes, checkTypography, runTypographyCheck } from '../../tools/lib/check-typography.js';

const NBSP = '\u00a0';
const REL_PATH = ['app', 'common', 'text.js'].join(path.sep);

/** @type {(body: string) => string} */
function appSource(body) {
	const hostRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-typography-'));
	const filePath = path.join(hostRoot, REL_PATH);

	fs.mkdirSync(path.dirname(filePath), { recursive: true });
	fs.writeFileSync(filePath, body);

	return hostRoot;
}

describe('Инструменты/check-typography', () => {
	test('checkTypography находит висячий союз и готовит замену на неразрывный пробел', () => {
		const hostRoot = appSource(/* js */ `export const TEXT = 'Купить стол и стул';\n`);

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
		const hostRoot = appSource(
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
		const hostRoot = appSource(/* js */ `export const AUTHOR = 'Л.Н. Толстой';\n`);

		try {
			const [violation] = checkTypography(hostRoot);

			assert.equal(violation?.text, 'Л.Н. Толстой');
			assert.deepEqual(violation?.edits, []);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('checkTypography не готовит правку в тексте с HTML-сущностью', () => {
		const hostRoot = appSource(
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
		const hostRoot = appSource(
			/* js */ `export const PREAMBLE = 'Нажимая на${NBSP}кнопку, вы${NBSP}соглашаетесь с${NBSP}';\n`,
		);

		try {
			assert.deepEqual(checkTypography(hostRoot), []);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('checkTypography не считает нарушением склейку вокруг тега в разметке', () => {
		const hostRoot = appSource(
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

	test('runTypographyCheck пропускает репозиторий без каталога app/', () => {
		const hostRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-typography-empty-'));

		try {
			assert.equal(runTypographyCheck(hostRoot, { isWrite: true }), 0);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('runTypographyCheck без isWrite не трогает файл, с isWrite — фиксирует безопасное', () => {
		const hostRoot = appSource(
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
});
