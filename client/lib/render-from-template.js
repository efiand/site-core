/** @type {(template?: string) => HTMLElement} */
function renderFromTemplate(template = '') {
	const wrapperElement = document.createElement('div');
	wrapperElement.innerHTML = template;
	return /** @type {HTMLElement} */ (wrapperElement.firstElementChild);
}

export { renderFromTemplate };
