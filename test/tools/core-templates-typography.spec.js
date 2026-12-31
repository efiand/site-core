import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkTypography } from '../../tools/lib/check-typography.js';

const coreRoot = fileURLToPath(new URL('../..', import.meta.url));
const TEMPLATES_DIR = 'common/templates';

/**
 * Хост судит свои `app/**` гейтом `check-typography`, а разметка ядра приезжает в его выдачу
 * через `#core/…` — нарушение в привозном шаблоне хост видит как собственную находку в
 * сгенерированном HTML. Направление правки поэтому обратное: шаблон обязан проходить гейт
 * заранее, и судит его ядро у себя.
 */
describe('Инструменты/типографика ядра', () => {
	test(`${TEMPLATES_DIR} проходит хостовую проверку типографики`, () => {
		const violations = checkTypography(coreRoot, TEMPLATES_DIR);

		assert.deepEqual(
			violations.map(
				({ edits, file, line, text }) =>
					`${file.split(path.sep).join('/')}:${line}: ${text}${edits.length === 0 ? ' — только вручную' : ''}`,
			),
			[],
		);
	});
});
