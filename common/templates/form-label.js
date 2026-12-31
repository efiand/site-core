/// <reference path="../../types/index.d.ts" />

/**
 * Метка поля — элемент блока `form-group`: издание стилизует её по классу, а не тегом внутри
 * блока (селектор по тегу ломает инкапсуляцию БЭМ), поэтому класс нужен и ядровым меткам: без
 * него стиль доходит только до тех меток, что разметило само издание. Обязательное поле
 * добавляет утилитарный `_required`. Без текста метка не выходит: `for` указывает на `id`
 * контроля, который появляется вместе с ней.
 *
 * @type {(params: FormLabelParams) => string}
 */
function renderFormLabel({ isRequired, label, name }) {
	if (!label) {
		return '';
	}

	// Список, а не интерполяция в атрибуте: пустая ветка оставляла бы хвостовой пробел в `class`.
	const labelClasses = ['form-group__label', isRequired ? '_required' : ''].filter(Boolean).join(' ');

	return /* html */ `<label class="${labelClasses}" for="${name}">${label}</label>`;
}

export { renderFormLabel };
