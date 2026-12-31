import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import { collectCssStructureViolations, registerCssStructureTests } from '#core/test-helpers/css-structure-tests.js';

const BROKEN_SOURCE = /* css */ `.promo {
	color: #cccccc;
}

@media (width <= 600px) {
	.promo {
		color: #ffffff;
	}
}

.promo__title {
	color: #cccccc;
}

.card {
	color: #cccccc;
}
`;

const CLEAN_SOURCE = /* css */ `.promo {
	color: #cccccc;
}
`;

/** @param {string} name @param {string} source @returns {string} */
function createTree(name, source) {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), `site-core-css-structure-${name}-`));
	const filePath = path.join(root, 'src', 'client', 'css', 'blocks', 'promo.css');

	fs.mkdirSync(path.dirname(filePath), { recursive: true });
	fs.writeFileSync(filePath, source);

	return root;
}

const cleanRoot = createTree('clean', CLEAN_SOURCE);

after(() => {
	fs.rmSync(cleanRoot, { force: true, recursive: true });
});

describe('Тест-хелперы/css-structure-tests', () => {
	// Фабрика регистрирует проверки на себе: чистое дерево проходит выбранным набором правил.
	registerCssStructureTests({ root: cleanRoot, rules: ['media-last', 'own-block'] });

	test('нарушения раскладываются по правилам и получают заголовок ядра', () => {
		const root = createTree('broken', BROKEN_SOURCE);

		try {
			const suites = collectCssStructureViolations({ root });

			assert.deepEqual(
				suites
					.filter((suite) => suite.violations.length > 0)
					.map(({ rule, title, violations }) => [rule, violations.length, title.length > 0]),
				[
					['media-last', 2, true],
					['own-block', 1, true],
				],
			);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('набор правил по умолчанию — весь объявленный ядром', () => {
		const root = createTree('default-rules', CLEAN_SOURCE);

		try {
			assert.deepEqual(
				collectCssStructureViolations({ root }).map((suite) => suite.rule),
				['media-last', 'media-plain', 'media-unique', 'own-block', 'own-element'],
			);
		} finally {
			fs.rmSync(root, { force: true, recursive: true });
		}
	});

	test('неизвестный идентификатор правила бросает, а не выключает проверку', () => {
		assert.throws(() => collectCssStructureViolations({ root: cleanRoot, rules: ['media-lat'] }), RangeError);
	});
});
