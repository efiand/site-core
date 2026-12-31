/// <reference path="../../types/index.d.ts" />

/** @type {(dict: Record<string, ComponentInitiator>) => void} */
function initComponents(dict) {
	for (const [name, initComponent] of Object.entries(dict)) {
		initElements(`[data-component="${name}"]`, initComponent);
	}
}

/** @type {(selector: string, initItem: ComponentInitiator) => void} */
function initElements(selector, initItem) {
	const elements = document.querySelectorAll(selector);
	elements.forEach((element) => {
		initItem(/** @type {HTMLElement} */ (element));
	});
}

export { initComponents, initElements };
