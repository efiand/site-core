/** @type {(item: DbItem, selectedValues?: (number | string)[]) => string} */
function renderOptionFromDbItem({ id, title }, selectedValues) {
	return /* html */ `
		<option
			value="${id}"
			${selectedValues?.includes(id) ? 'selected' : ''}
		>
			${title}
		</option>
	`;
}

/** @type {(params: SelectParams) => string} */
function renderSelect({ endpoint, isAddingSupport, isEmptySupport, isRequired, label, name, options, selectedValues }) {
	const requiredClass = isRequired ? 'class="_required"' : '';
	const labelTemplate = label
		? /* html */ `
				<label ${requiredClass} for="${name}">
					${label}
				</label>
			`
		: '';

	return /* html */ `
		<div class="form-group form-group--select">
			${labelTemplate}
			<div class="select">
				<select
					${label ? `id="${name}"` : ''}
					name="${name}"
					${endpoint ? `data-component="selectMenu" data-endpoint="${endpoint}"` : ''}
					${isRequired ? 'required' : ''}
				>
					${isEmptySupport ? /* html */ `<option value="" hidden></option>` : ''}
					${isAddingSupport ? /* html */ `<option value="0">ДОБАВИТЬ</option>` : ''}
					${options.map((item) => renderOptionFromDbItem(item, selectedValues)).join('')}
				</select>
			</div>
		</div>
	`;
}

export { renderSelect };
