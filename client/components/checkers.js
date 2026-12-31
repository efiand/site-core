/// <reference path="../../types/index.d.ts" />

import { openModal } from '#core/client/components/modal.js';

/** @type {ComponentInitiator} */
function initCheckers(element) {
	const innerElement = /** @type {HTMLElement} */ (element.firstElementChild);
	const { checkers = '' } = element.dataset;

	innerElement.dataset.modalId = checkers;

	document.querySelector(`[data-checkers-open="${checkers}"]`)?.addEventListener('click', () => {
		openModal(innerElement, true, () => {
			element.append(innerElement);
		});
	});
}

export { initCheckers };
