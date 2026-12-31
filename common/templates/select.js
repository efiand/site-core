/// <reference path="../../types/index.d.ts" />

import { renderFormLabel } from '#core/common/templates/form-label.js';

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
	return /* html */ `
		<div class="form-group form-group--select">
			${renderFormLabel({ isRequired, label, name })}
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
