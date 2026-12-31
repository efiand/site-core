/// <reference path="../../types/index.d.ts" />

/** @type {ComponentInitiator} */
function initPasswordInput(element) {
	const buttonElement = /** @type {HTMLButtonElement} */ (element.querySelector('button'));
	const inputElement = /** @type {HTMLInputElement} */ (element.querySelector('input'));

	buttonElement.addEventListener('click', () => {
		const isPassword = inputElement.type === 'password';
		inputElement.type = isPassword ? 'text' : 'password';
		inputElement.focus();
		buttonElement.ariaPressed = isPassword ? 'true' : 'false';
	});
}

export { initPasswordInput };
