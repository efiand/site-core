import { log } from '#core/common/lib/log.js';
import { minifyHtml } from '#core/server/lib/minify-html.js';

/** @type {() => { name: string; transform: (code: string, id: string) => Promise<string | void> }} */
function minifyHtmlLiterals() {
	return {
		name: 'minify-html-literals',

		async transform(code, id) {
			const htmlTemplateRegex = /\/\*\s*html\s*\*\/\s*`([\s\S]*?)`/g;
			let transformedCode = code;
			let match = htmlTemplateRegex.exec(code);

			while (match !== null) {
				const [fullMatch, htmlContent] = match;

				try {
					const minifiedHtml = await minifyHtml(htmlContent);
					transformedCode = transformedCode.replace(fullMatch, fullMatch.replace(htmlContent, minifiedHtml));
				} catch (error) {
					log.error(`❌ Ошибка минификации HTML в ${id}:`, error);
				}

				match = htmlTemplateRegex.exec(code);
			}

			return transformedCode;
		},
	};
}

export { minifyHtmlLiterals };
