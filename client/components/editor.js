/// <reference path="../../types/index.d.ts" />

import { debounce } from '#core/client/lib/debounce.js';
import { loadScript } from '#core/client/lib/load-script.js';
import { sanitizeHTML } from '#core/client/lib/sanitize-html.js';
import { TINYMCE_VERSION } from '#core/common/generated/vendor-versions.js';
import { buildAssetQuery } from '#core/common/lib/asset-version.js';
import { getSiteConfig } from '#core/common/lib/site-config.js';

const DEFAULT_ALLOWED_CLASS_NAMES = new Set(['_small']);
const DEFAULT_ALLOWED_TAGS = new Set(['a', 'b', 'br', 'li', 'ol', 'p', 'strong', 'ul']);

/** @type {(options?: CreateEditorInitOptions) => (target: HTMLElement) => Promise<void>} */
function createEditorInit({
	allowedClassNames = DEFAULT_ALLOWED_CLASS_NAMES,
	allowedTags = DEFAULT_ALLOWED_TAGS,
	tinymceVendorUrl = `/vendors/tinymce.js?v${TINYMCE_VERSION}`,
	toolbar = 'undo redo bold smallToggle bullist numlist link unlink clearContent code',
	validElements = 'a[href|target|rel],br,li,ol,p[class],strong/b,ul',
} = {}) {
	/** @type {import('tinymce').RawEditorOptions} */
	const config = {
		block_formats: 'Paragraph=p;',
		body_class: 'content',
		branding: false,
		browser_spellcheck: true,
		content_css: resolveEditorContentCss(),
		contextmenu: false,
		convert_urls: false,
		entity_encoding: 'raw',
		forced_root_block: undefined,
		license_key: 'gpl',
		menubar: false,
		plugins: 'autoresize code link lists',
		resize: false,
		setup(editor) {
			editor.ui.registry.addButton('clearContent', {
				onAction() {
					editor.setContent(sanitizeHTML(editor.getContent(), allowedTags, allowedClassNames));
					editor.save();
				},
				text: 'Очистить',
				tooltip: 'Очистить форматирование',
			});

			editor.ui.registry.addToggleButton('smallToggle', {
				onAction() {
					toggleClass(editor, '_small', new Set(['p']));
				},
				onSetup(/** @type {import('tinymce').ToggleButtonApi} */ api) {
					const onNodeChange = () => {
						const block = editor.selection.getStart();
						const element = editor.dom.getParent(block, 'p');
						api.setActive(element ? editor.dom.hasClass(element, '_small') : false);
					};

					editor.on('NodeChange', onNodeChange);
					return () => editor.off('NodeChange', onNodeChange);
				},
				text: 'small',
				tooltip: 'Мелкий текст',
			});

			const sync = debounce(() => editor.save(), 200);
			editor.on('input', sync);
			editor.on('change', sync);
		},
		skin: 'oxide',
		statusbar: false,
		toolbar,
		toolbar_mode: 'wrap',
		valid_elements: validElements,
	};

	return async function initEditor(target, /** @type {import('tinymce').RawEditorOptions} */ overrides = {}) {
		if (!window.tinymce) {
			await loadScript(tinymceVendorUrl);
		}

		const options = {
			...config,
			...overrides,
			content_css: typeof overrides.content_css === 'string' ? overrides.content_css : resolveEditorContentCss(),
			target,
		};

		if ('article' in target.dataset) {
			options.valid_elements = `${options.valid_elements},h2`;
		}

		window.tinymce?.init(/** @type {import('tinymce').RawEditorOptions} */ (options));
	};
}

/** @type {() => string} */
function resolveEditorContentCss() {
	const { editorContentCssDev, editorContentCssProd, isDev, version } = getSiteConfig();

	if (isDev) {
		return editorContentCssDev || '/client/css/main.css';
	}

	if (editorContentCssProd) {
		return editorContentCssProd.includes('?')
			? editorContentCssProd
			: `${editorContentCssProd}${buildAssetQuery(version.CSS)}`;
	}

	return `/bundles/main.css${buildAssetQuery(version.CSS)}`;
}

/** @type {(editor: import('tinymce').Editor, className: string, allowedBlockTags: Set<string>) => void} */
function toggleClass(editor, className, allowedBlockTags) {
	const blocks = editor.selection.getSelectedBlocks();
	if (!blocks.length) {
		return;
	}

	editor.undoManager.transact(() => {
		for (const block of blocks) {
			if (allowedBlockTags.has(block.nodeName.toLowerCase())) {
				editor.dom.toggleClass(block, className);
			}
		}
	});
}

export { createEditorInit };
