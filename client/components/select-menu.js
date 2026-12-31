/// <reference path="../../types/index.d.ts" />

/** @type {ComponentInitiator} */
function initSelectMenu(element) {
	const { endpoint = '' } = element.dataset;
	element.addEventListener('change', () => {
		const { value } = /** @type {HTMLSelectElement} */ (element);
		if (value) {
			window.location.href = `${endpoint}/${value}`;
		}
	});
}

export { initSelectMenu };
