/// <reference path="../../types/index.d.ts" />

const DATE_PARTS_REGEXP = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?/u;

/** Назывной падеж: дата стоит сама по себе, родить её нечему — «август 1941», а не «августа 1941» */
const MONTHS_RU_NOMINATIVE = [
	'январь',
	'февраль',
	'март',
	'апрель',
	'май',
	'июнь',
	'июль',
	'август',
	'сентябрь',
	'октябрь',
	'ноябрь',
	'декабрь',
];

/**
 * Дата с известной точностью: несуществующие день и месяц не выдумываются — год
 * показывается годом, месяц — «месяц год», полный день — `DD.MM.YYYY`. Точность
 * приходит отдельным параметром, а не выводится из строки: данные хранят coarse-дату
 * целиком (`1975-01-01` вместо неизвестного дня), и по заполнителю не отличить
 * «известен день» от «известен только год». Пустой вход и вход не-дата дают пустой
 * результат, месяц вне календаря даёт год; разделитель месяца и года — обычный
 * пробел, типограф его не склеивает (в исходной подписи автора тот же пробел).
 *
 * @type {(date: SiteDatetimeInput, precision?: SiteDatePrecision) => string}
 */
function formatDateByPrecision(date, precision = 'day') {
	const [, year = '', month = '', day = ''] = DATE_PARTS_REGEXP.exec(date.trim()) ?? [];

	if (!year) {
		return '';
	}

	if (precision === 'year' || !month) {
		return year;
	}

	if (precision === 'month' || !day) {
		const monthName = MONTHS_RU_NOMINATIVE[Number(month) - 1];

		return monthName ? `${monthName} ${year}` : year;
	}

	return `${day}.${month}.${year}`;
}

export { formatDateByPrecision };
