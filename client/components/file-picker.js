/// <reference path="../../types/index.d.ts" />

const PREVIEW_IMAGE_VAR = '--preview-image';

/** @type {ComponentInitiator} */
function initFilePicker(element) {
	const inputElement = /** @type {HTMLInputElement} */ (element.querySelector('[type="file"]'));

	inputElement.addEventListener('change', () => {
		const file = inputElement.files?.[0];

		if (file) {
			element.dataset.hasPreview = '';
			element.style.setProperty(PREVIEW_IMAGE_VAR, `url("${URL.createObjectURL(file)}")`);
			return;
		}

		delete element.dataset.hasPreview;
		element.style.removeProperty(PREVIEW_IMAGE_VAR);
	});
}

export { initFilePicker };
