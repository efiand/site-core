import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import {
	ALL_CSS_STRUCTURE_RULES,
	DEFAULT_CSS_STRUCTURE_RULES,
	checkCssStructure,
	checkFileStructure,
	formatCssStructureViolations,
} from '../../tools/lib/check-css-structure.js';

const BLOCKS = 'src/client/css/blocks';

/** @param {string} name @returns {string} */
function createFixture(name) {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), `site-core-css-structure-${name}-`));

	fs.mkdirSync(path.join(root, BLOCKS), { recursive: true });

	return root;
}

/** @param {string} root @param {string} file @param {string} source */
function writeCss(root, file, source) {
	fs.writeFileSync(path.join(root, BLOCKS, file), source);
}

describe('Инструменты/check-css-structure', () => {
	test('по умолчанию включены правила, записанные в конвенции', () => {
		assert.deepEqual(DEFAULT_CSS_STRUCTURE_RULES, ['media-last', 'own-block']);

		for (const rule of DEFAULT_CSS_STRUCTURE_RULES) {
			assert.ok(ALL_CSS_STRUCTURE_RULES.includes(rule), `${rule} отсутствует в наборе`);
		}
	});

	test('media-last ловит правило верхнего уровня после @media', () => {
		const root = createFixture('media-last');

		try {
			writeCss(
				root,
				'card.css',
				/* css */ `.card {
	color: var(--ink);
}

@media (max-width: 600px) {
	.card {
		color: var(--ink-soft);
	}
}

.card__title {
	margin-block: 0;
}
`,
			);

			const violations = checkCssStructure(root);

			assert.equal(violations.length, 1);
			assert.deepEqual(
				{ file: violations[0]?.file, line: violations[0]?.line, rule: violations[0]?.rule },
				{ file: `${BLOCKS}/card.css`, line: 11, rule: 'media-last' },
			);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('media-unique и media-plain включаются только флагом хоста', () => {
		const root = createFixture('media-flags');

		try {
			writeCss(
				root,
				'promo.css',
				/* css */ `@media screen and (max-width: 700px) {
	.promo {
		font-size: 1rem;
	}
}

@media (max-width: 900px) {
	.promo__title {
		font-size: 1.4rem;
	}
}

@media (max-width: 900px) {
	.promo__note {
		display: none;
	}
}
`,
			);

			// `screen and` и повтор запроса в конвенции не записаны: ядро их не требует.
			assert.deepEqual(checkCssStructure(root), []);

			const violations = checkCssStructure(root, { rules: ['media-plain', 'media-unique'] });

			assert.deepEqual(
				violations.map(({ line, rule }) => ({ line, rule })),
				[
					{ line: 1, rule: 'media-plain' },
					{ line: 7, rule: 'media-unique' },
				],
			);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('own-block ловит чужой класс, allowedClasses его снимает', () => {
		const root = createFixture('own-block');

		try {
			writeCss(
				root,
				'card.css',
				/* css */ `.card {
	--gap: 1rem;
}

.card__cover {
	aspect-ratio: 4 / 3;
}

.promo,
.card__title {
	color: var(--ink);
}

[data-hydrated='card'] .card {
	display: grid;
}
`,
			);

			const violations = checkCssStructure(root, { rules: ['own-block'] });

			assert.equal(violations.length, 1);
			assert.deepEqual(
				{ detail: violations[0]?.detail, line: violations[0]?.line, rule: violations[0]?.rule },
				{ detail: '.promo → .promo', line: 9, rule: 'own-block' },
			);
			assert.deepEqual(checkCssStructure(root, { allowedClasses: ['promo'], rules: ['own-block'] }), []);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('own-element требует класс вместо вложенного тега', () => {
		const root = createFixture('own-element');

		try {
			writeCss(
				root,
				'table.css',
				/* css */ `.table__row td {
	padding: 0;
}

.table__cell {
	vertical-align: top;
}
`,
			);

			assert.deepEqual(checkCssStructure(root), []);

			const violations = checkCssStructure(root, { rules: ['own-element'] });

			assert.equal(violations.length, 1);
			assert.equal(violations[0]?.detail, '.table__row td');
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('преамбула @media через запятую не читается селектором', () => {
		const root = createFixture('media-comma');

		try {
			writeCss(
				root,
				'card.css',
				/* css */ `@media (max-width: 767px), (max-height: 600px) {
	.card__info {
		opacity: 0;
	}

	.card__corner img {
		display: none;
	}
}
`,
			);

			// Запятая делит список условий, а не список селекторов: вторая часть запроса без
			// ведущего `@` притворилась бы селектором с вложенным тегом, а настоящий селектор
			// внутри той же ветки обязан остаться найденным.
			const violations = checkCssStructure(root, { rules: ['own-block', 'own-element'] });

			assert.deepEqual(
				violations.map(({ detail, rule }) => ({ detail, rule })),
				[{ detail: '.card__corner img', rule: 'own-element' }],
			);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('файлы ядра проверяет ядро, а не хост', () => {
		const root = createFixture('core-files');

		try {
			writeCss(
				root,
				'content.core.css',
				/* css */ `.sidebar {
	color: var(--ink);
}
`,
			);

			assert.deepEqual(checkCssStructure(root, { rules: ['own-block'] }), []);
			assert.equal(checkCssStructure(root, { includeCoreFiles: true, rules: ['own-block'] }).length, 1);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('номера строк соответствуют исходнику, а не тексту без комментариев', () => {
		const root = createFixture('comments');

		try {
			writeCss(
				root,
				'notes.css',
				/* css */ `/* комментарий
 * в несколько строк
 */
.notes {
	color: var(--ink);
}

@media (max-width: 600px) {
	.notes__item {
		color: var(--ink-soft);
	}
}

/* правило ниже — уже после @media */
.notes__more {
	display: block;
}
`,
			);

			const violations = checkCssStructure(root);

			assert.deepEqual(
				violations.map(({ line, rule }) => ({ line, rule })),
				[{ line: 15, rule: 'media-last' }],
			);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('неизвестное правило — ошибка, а не молчаливый пропуск', () => {
		const root = createFixture('unknown-rule');

		try {
			writeCss(root, 'plain.css', /* css */ `.plain {\n	color: red;\n}\n`);

			assert.throws(
				() => checkCssStructure(root, { rules: ['media-lst'] }),
				(error) => error instanceof RangeError && error.message.includes('media-lst'),
			);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('checkFileStructure не требует имени файла блока для правил @media', () => {
		const violations = checkFileStructure({
			filePath: 'src/client/css/common/global.css',
			rules: ALL_CSS_STRUCTURE_RULES,
			source: /* css */ `.a {
	color: red;
}

@media (max-width: 600px) {
	.a {
		color: blue;
	}
}

.sidebar {
	/* чужой блок здесь допустим: файл не в blocks/ */
	color: green;
}
`,
		});

		assert.deepEqual(
			violations.map(({ rule }) => rule),
			['media-last'],
		);
	});

	test('formatCssStructureViolations возвращает пустую строку без нарушений', () => {
		assert.equal(formatCssStructureViolations([]), '');

		const message = formatCssStructureViolations([
			{ detail: '.promo → .promo', file: 'blocks/card.css', line: 12, rule: 'own-block' },
		]);

		assert.ok(message.startsWith('❌ error: check-css-structure'), message);
		assert.ok(message.includes('  blocks/card.css:12 — own-block: .promo → .promo'), message);
	});
});
