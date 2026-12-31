/// <reference path="../../types/index.d.ts" />

/** @type {ComponentInitiator} */
function initSubmitter(element) {
	element.closest('form')?.addEventListener('submit', () => {
		element.setAttribute('aria-disabled', 'true');
		element.dataset.loading = '';
	});
}

export { initSubmitter };
