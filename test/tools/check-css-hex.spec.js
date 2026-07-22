import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import { checkCssHexColors, formatCssHexViolations } from '../../tools/lib/check-css-hex.js';

describe('Инструменты/check-css-hex', () => {
	test('checkCssHexColors ловит #rgb и пропускает #rrggbb', () => {
		const hostRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-css-hex-'));

		try {
			fs.mkdirSync(path.join(hostRoot, 'src/client/css/blocks'), { recursive: true });
			fs.writeFileSync(
				path.join(hostRoot, 'src/client/css/blocks/demo.css'),
				/* css */ `.demo { color: #ccc; border-color: #aabbcc; }\n`,
			);

			const violations = checkCssHexColors(hostRoot);

			assert.equal(violations.length, 1);
			assert.equal(violations[0]?.color, '#ccc');
		} finally {
			fs.rmSync(hostRoot, { force: true, recursive: true });
		}
	});

	test('formatCssHexViolations возвращает пустую строку без нарушений', () => {
		assert.equal(formatCssHexViolations([]), '');
	});
});
