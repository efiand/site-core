/**
 * Число с существительным в нужной форме русского счёта и неразрывным пробелом:
 * «1 произведение», «2 произведения», «45 произведений». `forms` — три формы
 * подряд: для «1», для «2-4» и для «5-20»; своей таблицы склонений в ядре нет,
 * словарь остаётся у хоста. Форма берётся по последнему числительному, поэтому
 * составные числа считаются по последней цифре: «43 произведения»,
 * «101 произведение» (исключения — 11-14).
 *
 * @type {(count: number, forms: string[]) => string}
 */
function formatCountWithNoun(count, forms) {
	return `${count} ${forms[getPluralFormIndex(count)]}`;
}

/**
 * Индекс формы: 1 (кроме 11) — первая, 2-4 (кроме 12-14) — вторая, остальные —
 * третья.
 *
 * @type {(count: number) => number}
 */
function getPluralFormIndex(count) {
	const mod10 = count % 10;
	const mod100 = count % 100;

	if (mod10 === 1 && mod100 !== 11) {
		return 0;
	}

	if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
		return 1;
	}

	return 2;
}

export { formatCountWithNoun };
