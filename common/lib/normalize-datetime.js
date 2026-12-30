/// <reference path="../../types/index.d.ts" />

const DATE_DISPLAY_REGEXP = /^(\d{4})-(\d{2})-(\d{2})/;
const DATE_ONLY_REGEXP = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATETIME_REGEXP = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)(Z|[+-]\d{2}:\d{2})?$/;
// Длина machine-readable значения при точности ниже дня: `YYYY-MM` и `YYYY`; `day` — без обрезки.
/** @type {Partial<Record<SiteDatePrecision, number>>} */
const PRECISION_LENGTHS = { month: 7, year: 4 };

/**
 * Нормализует дату/время для `datetime`, sitemap `lastmod` и др.: date-only → `YYYY-MM-DD`, иначе ISO `…T…`.
 *
 * @type {(value: SiteDatetimeInput) => string}
 */
function normalizeDatetime(value) {
	const trimmed = value.trim();

	if (DATE_ONLY_REGEXP.test(trimmed)) {
		return trimmed;
	}

	const isoMatch = ISO_DATETIME_REGEXP.exec(trimmed);

	if (isoMatch) {
		const [, datePart, timePart, zone = ''] = isoMatch;

		return `${datePart}T${timePart}${zone}`;
	}

	const dateMatch = DATE_DISPLAY_REGEXP.exec(trimmed);

	return dateMatch ? `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}` : '';
}

/**
 * Снимает с даты то, чего в данных нет: `1994-01-01` при точности «год» даёт `1994`, а не
 * заполнитель января — `datetime` и JSON-LD перестают утверждать несуществующий день.
 * Значение берётся из `normalizeDatetime`, поэтому ISO с временем усекается до той же даты.
 * Точность `day` оставляет значение как есть: время из поля не выбрасывается — `lastmod` в
 * sitemap его хочет, и обрезка до десяти символов убила бы его.
 * Формы `YYYY` и `YYYY-MM` разрешены спецификацией `datetime` у `<time>` (четыре и более
 * ASCII-цифры читаются как год, «valid month string» — как месяц).
 *
 * @type {(value: SiteDatetimeInput, precision?: SiteDatePrecision) => string}
 */
function truncateDatetime(value, precision = 'day') {
	const normalized = normalizeDatetime(value);
	const length = PRECISION_LENGTHS[precision];

	return length ? normalized.slice(0, length) : normalized;
}

export { normalizeDatetime, truncateDatetime };
