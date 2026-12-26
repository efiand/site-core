import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import { buildMarkdownArgv, runMarkdownLint } from '../../tools/lib/lint-markdown.js';

const ALIGNED_PROSE_DOC = ['# Заголовок', '', 'Текст\tвыровнен табом', ''].join('\n');
const ASTERISK_LIST_DOC = ['# Заголовок', '', '* один', '* два', ''].join('\n');
const DASH_LIST_DOC = ['# Заголовок', '', '- один', '- два', ''].join('\n');
const TAB_FENCE_DOC = [
	'# Заголовок',
	'',
	'Пример на JS:',
	'',
	'```js',
	'function f() {',
	'\treturn 1;',
	'}',
	'```',
	'',
].join('\n');

/** @type {(doc: string) => string} */
function markdownRoot(doc) {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-markdown-'));

	fs.writeFileSync(path.join(root, 'doc.md'), doc);

	return root;
}

describe('Инструменты/lint-markdown', () => {
	test('buildMarkdownArgv ставит глоб в начало, пресет — в --config, --fix — только для записи', () => {
		const argv = buildMarkdownArgv();
		const fixArgv = buildMarkdownArgv({ isWrite: true });

		assert.equal(argv[0], '**/*.md');
		assert.equal(argv[1], '--config');
		assert.equal(path.basename(argv[2]), 'markdownlint.core.jsonc');
		assert.equal(argv.includes('--fix'), false);
		assert.equal(fixArgv.at(-1), '--fix');
	});

	test('runMarkdownLint не считает табы внутри fenced code нарушением', async () => {
		const root = markdownRoot(TAB_FENCE_DOC);

		try {
			assert.equal(await runMarkdownLint(root), 0);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('runMarkdownLint ловит таб в прозе и стиль списка вне кода', async () => {
		const proseRoot = markdownRoot(ALIGNED_PROSE_DOC);
		const listRoot = markdownRoot(ASTERISK_LIST_DOC);

		try {
			assert.equal(await runMarkdownLint(proseRoot), 1);
			assert.equal(await runMarkdownLint(listRoot), 1);
		} finally {
			fs.rmSync(proseRoot, { force: true, recursive: true });
			fs.rmSync(listRoot, { force: true, recursive: true });
		}
	});

	test('runMarkdownLint с isWrite правит стиль списка на пресетный', async () => {
		const root = markdownRoot(ASTERISK_LIST_DOC);
		const filePath = path.join(root, 'doc.md');

		try {
			assert.equal(await runMarkdownLint(root, { isWrite: true }), 0);
			assert.equal(fs.readFileSync(filePath, 'utf8'), DASH_LIST_DOC);
			assert.equal(await runMarkdownLint(root), 0);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});
});
