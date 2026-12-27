import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import {
	checkCssTextDecorationShorthands,
	formatCssTextDecorationViolations,
} from '../../tools/lib/check-css-text-decoration.js';

describe('Инструменты/check-css-text-decoration', () => {
	test('checkCssTextDecorationShorthands ловит шортханд и пропускает длинные свойства', () => {
		const hostRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-css-text-decoration-'));

		try {
			fs.mkdirSync(path.join(hostRoot, 'src/client/css/blocks'), { recursive: true });
			fs.writeFileSync(
				path.join(hostRoot, 'src/client/css/blocks/demo.css'),
				/* css */ `.demo {
	text-decoration: none;
}

.demo__link {
	color: var(--color-link);
	text-decoration-color: transparent;
	text-decoration-line: underline;
	text-decoration-style: dashed;
}

.demo__muted {
	transition-property: text-decoration-color;
}

.demo__prose {
	--content-link-text-decoration: none;
}

/* .demo__comment { text-decoration: underline; } */
`,
			);

			const violations = checkCssTextDecorationShorthands(hostRoot);

			assert.equal(violations.length, 1);
			assert.equal(violations[0]?.declaration, 'text-decoration: none;');
			assert.equal(violations[0]?.file, 'src/client/css/blocks/demo.css');
			assert.equal(violations[0]?.line, 2);
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('formatCssTextDecorationViolations возвращает пустую строку без нарушений', () => {
		assert.equal(formatCssTextDecorationViolations([]), '');
	});
});
