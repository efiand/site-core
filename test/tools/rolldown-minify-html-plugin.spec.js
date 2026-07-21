import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { minifyHtmlLiterals } from '../../config/rolldown-minify-html-plugin.js';

describe('Инструменты/rolldown-minify-html-plugin', () => {
	test('minifyHtmlLiterals сжимает /* html */ литералы', async () => {
		const plugin = minifyHtmlLiterals();
		const source = `const markup = /* html */ \`
			<div>
				<p>  Hello   </p>
			</div>
		\`;`;

		const result = await plugin.transform?.(source, 'test.js');

		assert.match(String(result), /<div>/);
		assert.doesNotMatch(String(result), /\n\s+<p>/);
	});
});
