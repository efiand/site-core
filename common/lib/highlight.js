/** @type {(text?: string, query?: string) => string} */
function highlight(text = '', query = '') {
	if (!query) {
		return text;
	}

	const regexp = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
	return text.replace(regexp, /* html */ `<mark>$1</mark>`);
}

export { highlight };
