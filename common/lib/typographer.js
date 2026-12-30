// Единая настройка `typograf` для ядра и хостов: проверку (`tools/lib/check-typography.js`)
// и подготовку текста (`server/lib/prepare-text.js`) должен проходить один и тот же набор
// правил, иначе автофикс линта расходится с тем, что отдаёт рендер.
//
// Включается `common/nbsp/afterNumber` — «24 августа» склеивается неразрывным пробелом.
// Выключаются: `common/punctuation/quoteLink` — правило переносит кавычку внутрь тега ссылки
// и портит разметку (кавычка вокруг названия-ссылки остаётся там, где её написал шаблон);
// `ru/punctuation/exclamation` — правило схлопывает «!!» и «!!!» в один знак, а в художественном
// тексте это авторская интонация, а не опечатка (одинарную «,,» снимает
// `common/punctuation/delDoublePunctuation`, она остаётся включённой).
import Typograf from 'typograf';

const DISABLED_RULES = ['common/punctuation/quoteLink', 'ru/punctuation/exclamation'];
const ENABLED_RULES = ['common/nbsp/afterNumber'];
const LOCALE = ['ru', 'en-US'];

/** @type {() => import('#core/common/lib/typographer.js').Typographer} */
function createTypographer() {
	// Тип экземпляра описан в sidecar-декларации: под `nodenext` дефолтный импорт CJS-пакета
	// typograf — namespace без конструктора, поэтому класс из пакета здесь недоступен.
	// @ts-expect-error
	return new Typograf({ disableRule: DISABLED_RULES, enableRule: ENABLED_RULES, locale: LOCALE });
}

export { createTypographer };
