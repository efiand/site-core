/** @type {(params: TextareaParams) => string} */
function renderTextarea({
	className = '',
	isArticle,
	isEditor = true,
	isRequired,
	label,
	maxlength = 3000,
	name,
	rows = 5,
	value = '',
}) {
	const requiredClass = isRequired ? 'class="_required"' : '';
	const labelTemplate = label
		? /* html */ `
				<label ${requiredClass} for="${name}">
					${label}
				</label>
			`
		: '';

	return /* html */ `
		<div class="form-group ${className}">
			${labelTemplate}
			${value ? /* html */ `<!-- html-validate-disable-next no-raw-characters: HTML in textarea -->` : ''}
			<textarea
				${label ? `id="${name}"` : ''}
				name="${name}"
				maxlength="${maxlength}"
				rows="${rows}"
				${isRequired ? 'required' : ''}
				${isEditor ? 'data-component="editor"' : ''}
				${isArticle ? 'data-article' : ''}
			>${value || ''}</textarea>
		</div>
	`;
}

export { renderTextarea };
