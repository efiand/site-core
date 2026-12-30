/// <reference path="../../types/index.d.ts" />

import { formatDateByPrecision } from '#core/common/lib/format-date-by-precision.js';
import { truncateDatetime } from '#core/common/lib/normalize-datetime.js';

/**
 * Рендерит `<time>`: `datetime` из `date` (`SiteDatetimeInput`), текст — `text` или дата,
 * урезанная до `precision`. Точность ниже дня (`month`, `year`) убирает заполнитель и из
 * машинного значения, и из текста: `1994-01-01` с годом на виду даёт
 * `<time datetime="1994">1994</time>`, а не 1 января. Дата, не разобранная как `date`,
 * остаётся текстом без `datetime` — то, что не удалось распознать, не выдумывается.
 *
 * @type {(options?: RenderTimeTagOptions) => string}
 */
function renderTimeTag({ className, date = null, precision = 'day', text = '' } = {}) {
	const dateValue = date?.trim() ?? '';
	const textValue = text.trim();

	if (!dateValue && !textValue) {
		return '';
	}

	const datetime = dateValue ? truncateDatetime(dateValue, precision) : '';
	const content = textValue || formatDateByPrecision(dateValue, precision) || dateValue;

	if (!datetime && !content) {
		return '';
	}

	const parts = [className ? `class="${className}"` : '', datetime ? `datetime="${datetime}"` : ''];
	const attributes = parts.filter(Boolean).join(' ');

	return /* html */ `<time ${attributes}>${content}</time>`;
}

export { renderTimeTag };
