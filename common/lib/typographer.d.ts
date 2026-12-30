/**
 * Форма экземпляра typograf, используемая ядром и хостами. Тип класса из пакета недоступен при
 * `module: nodenext`: typograf отдаёт CJS-декларацию с `export default`, и дефолтный импорт
 * разворачивается в namespace без конструктора — поэтому описана нужная часть интерфейса.
 */
type Typographer = {
	disableRule: (ruleName: string | string[]) => void;
	enableRule: (ruleName: string | string[]) => void;
	execute: (text: string | number) => string;
};

/** Типограф с настройками издания; экземпляр переиспользуется (правила компилируются при создании). */
declare function createTypographer(): Typographer;

export { Typographer, createTypographer };
