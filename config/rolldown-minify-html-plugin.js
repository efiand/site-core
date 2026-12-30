import { log } from '#core/common/lib/log.js';
import { minifyHtml } from '#core/server/lib/minify-html.js';

const HTML_TEMPLATE_REGEXP = /\/\*\s*html\s*\*\/\s*`([\s\S]*?)`/gu;

/** @type {() => { name: string; transform: (code: string, id: string) => Promise<string | void> }} */
function minifyHtmlLiterals() {
	return {
		name: 'minify-html-literals',

		async transform(code, id) {
			let transformedCode = code;

			for (const [fullMatch, htmlContent] of code.matchAll(HTML_TEMPLATE_REGEXP)) {
				try {
					const minifiedHtml = await minifyHtml(htmlContent);
					transformedCode = transformedCode.replace(fullMatch, fullMatch.replace(htmlContent, minifiedHtml));
				} catch (error) {
					log.error(`❌ Ошибка минификации HTML в ${id}:`, error);
				}
			}

			return transformedCode;
		},
	};
}

export { minifyHtmlLiterals };
