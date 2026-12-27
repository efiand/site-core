# Стиль кода

## Именование

- Булевы переменные и свойства — с префиксом `is*` (`isDev`, `isApi`) или `has*`, если по смыслу лучше «есть/подключено» (`hasPagesCache`), а не состояние (`isAuthorized`).
- Обработчики событий — `on*` (`onMessage`), не `*Handler`.
- Экспортируемые функции — с **глаголом** (`buildAssetQuery`, `prepareText`, `getEmailLink`, `minifyHtml`); исключения: предикаты `is*`, обработчики `on*`, фабрики `create*`, шаблоны `render*`.
- Кнопки: `button`, не `btn`; ссылки на DOM — с суффиксом `Element` (`buttonElement`, `svgElement`).
- Функции создания DOM: `createSvgElement`, не `createSvg`; файл — `create-svg-element.js`.
- Шаблонные функции рендеринга — `render*`; HTML-константы — `*_TEMPLATE`.
- Однобуквенные имена переменных и параметров не используй; исключение — счётчики `i`, `j`, `k` при итерировании.
- Намеренно неиспользуемые привязки — имя с префиксом `_` (`_removedEntry`), не голый `_`.
- **Юникод:** типографские символы (`«»`, неразрывный пробел, тире) — **литералами** в исходнике везде: JS, CSS, HTML-шаблоны. Не HTML-entities (`&nbsp;`, `&laquo;`) и не `\uXXXX`-escape.

## Константы модуля

- **UPPER_SNAKE_CASE** — скалярные литералы и неизменяемые таблицы.
- **camelCase** — реестры (`version` → `version.CSS`), объекты-сервисы (`log`).

## Кеш-бастинг (хосты)

Реестр `version` в `app/common/configure-site.js` хоста + `buildAssetQuery()` из [`common/lib/asset-version.js`](../common/lib/asset-version.js) → `?v=N&core=X.Y.Z`.

- Если в текущих правках (`git diff HEAD`) изменились связанные файлы — увеличь соответствующее свойство `version` на 1.
- Связи по умолчанию: `version.CSS` → `src/client/css/**`, `postcss.config.js`; `version.JS` → `src/client/**/*.js`.
- Новый ключ `version.*` — вместе с использованием в шаблоне и явной привязкой к файлам в этом списке (дополнения — в rules хоста при нестандартных путях).
- Не инкрементируй, если связанные файлы не менялись; не дублируй инкремент в тех же правках.

## Порядок в модуле

- **`/// <reference path="…" />`** — в начале файла (до импортов), если модуль использует именованные типы из [`types/`](../types/) или colocated `.d.ts`; для shared-типов — обычно `../types/index.d.ts` в `tools/`, `/// <reference path="../../types/index.d.ts" />` в `common/` / `server/` / `test/`.
- **Импорты** — после reference (Biome `organizeImports`); именованные specifiers в `import { … }` — по алфавиту (`identifierOrder: lexicographic`).
- **Константы** — после импортов; блоки модульных `const` / `export const` с именами **UPPER_SNAKE_CASE** (до первой top-level `function`) — **по алфавиту идентификаторов** (пары `CORE_*` / `HOST_*` и другие однотипные — не группировать по роли, сортировать в общем списке: `CORE_BIOME_…` перед `CORE_WORKFLOW_…` перед `HOST_…`); проверка — [`tools/check-const-order.js`](../tools/check-const-order.js). Остальные top-level `const` (camelCase, зависимости между объявлениями в CLI) — по конвенции, без автоматической проверки.
- **Функции** — без `export` у объявления; **между соседними top-level `function` / `async function` — одна пустая строка** (между `}` предыдущей и `/**` следующей; JSDoc и её `function` / `async function` — **без пустой строки между ними**). Только между **объявлениями** функций — не в исполняемом коде и не в шаблонных литералах разметки. Новую top-level `function` / `async function` **сразу** вставляй в алфавитную позицию среди соседних объявлений — не дописывай в конец блока с расчётом «поправлю потом». Biome не покрывает — [`tools/check-function-order.js`](../tools/check-function-order.js).
- **Роуты** (`**/routes/**`) — после SQL/`const` и объекта `*Route` — вспомогательные `function` **в конце модуля** (перед `export { … }`), **по алфавиту между собой**; вызовы хелперов в `const` выше объявлений допустимы (hoisting). **Не** поднимать хелперы в начало файла.
- **Экспорт** — один блок `export { … }` **в конце файла** (Biome `useExportsLast`); имена в блоке — **по алфавиту** (Biome `organizeImports`, `identifierOrder: lexicographic`). Inline `export function` / `export const` / `export default` **запрещены** (`noDefaultExport`); default export не используем.
- **Top-level исполняемый код** — после функций, до `export { … }`; в `tools/` — в конце файла перед экспортом.
- **Свойства в деструктуризации** параметров — по алфавиту (включая порядок полей в `@type`-сигнатуре функции).

## Комментарии

- JSDoc у экспортируемых функций — когда добавляет описание, именованный тип (`LayoutData`, `RouteMethod`) или неочевидный возврат.
- Не дублируй типы, видимые из дефолтов и сигнатуры (пример: `renderInnerPage({ heading = '', pathname = '', template = '' } = {})`).
- **Не добавляй `@type`**, если тип **очевиден из реализации** и `tsc`/IDE выводят его без JSDoc: ``function buildQuery() { return `…`; }`` — не `@type {() => string}`; `const heading = 'Заголовок'` — не `@type {string}`; параметры с простым телом и одним `return` литерала/шаблона. Оставляй `@type`, когда без него тип не выводится или нужен именованный тип из [`types/`](../types/) (`RouteMethod`, `SitemapPage`, union сложнее веток, `processDb<T>`).
- Именованные типы для `.js` — **`/// <reference />` + `type` / `interface` в [`types/`](../types/)** (тематический `.d.ts`, подключённый через [`types/index.d.ts`](../types/index.d.ts)) или colocated `.d.ts` у export-модуля. **`@typedef` в `.js` не используй** — вынеси тип в `.d.ts`.
- Типизацию функций — одним `@type` с сигнатурой `(params) => Return`, не отдельными `@param` / `@returns`; строка `@type` не длиннее `lineWidth` из [`config/biome.core.json`](../config/biome.core.json) (120). Не влезает — именованный тип в [`types/`](../types/) и короткий `@type {(…) => TypeName}`; крайний случай — `@param` / `@returns`. Объектный тип в одной сигнатуре — inline в `@type`, без `@typedef`.
- `@type` оставляй, когда без него тип не выводится: `.d.ts`-тип, `typeof` от константы, union сложнее дефолтов, generic-вызов (`processDb<SitemapPage[]>(…)`).
- Между текстовым описанием и тегами JSDoc — пустая строка (`*` на отдельной строке).
- **Перед закрывающим `*/` внутри JSDoc пустой строки быть не должно** — тег `@type` / `@param` / `@returns` сразу над `*/`.
- Однострочный `/** @type {…} */` — открытие и `*/` на **одной** строке; не разрывать `*/` на следующую. Комментарий и типизируемая сущность (`function`, `const`, `return …`) — **соседние строки**, без пустой строки между ними. Проверка [`check-function-order.js`](../tools/check-function-order.js) — только block-JSDoc перед top-level `function`, не inline-cast и не вложенные объявления.
- Проверка JSDoc — [`tools/check-function-order.js`](../tools/check-function-order.js) (Biome не покрывает).
- Внутри функций — обычные комментарии там, где JSDoc не сработает.

## JavaScript и DOM

- Объявляй функции через `function`; стрелочные — для колбэков.
- IE не поддерживаем: современные API без fallback'ов.
- Предпочитай `const`, `.append()` / `.prepend()` вместо `appendChild`, `className` для новых HTML-элементов; у `SVGSVGElement` — `classList`.
- Деструктуризация где уместно (`useDestructuring`).
- Строки собирай шаблонными литералами, не оператором `+`. Biome (`useTemplate`, `noUselessStringConcat`) ловит склейку с литералом (`'a' + name`), но **не** чисто идентификаторы (`RULES_TEMPLATE + TABLE_TEMPLATE`) — такие случаи только по конвенции.
- Не вызывай `.toString()` там, где значение и так станет строкой.
- Повторный доступ к значению или узлу (2+) — локальная константа (DOM — с суффиксом `Element`).
- Не заводи алиас без добавленной ценности: `const pages = STATIC_PAGES` — используй импорт напрямую.
- В пользовательском тексте — Unicode (`☹`, `→`, `…`), не ASCII-замены.

## Шаблонные литералы разметки

- Перед литералом с HTML, XML, SQL, CSS или JS (фрагмент другого языка внутри шаблонной строки) — `/* css */`, `/* html */`, `/* js */`, `/* sql */` или `/* xml */`; подсветка в IDE — расширение [`es6-string-html`](https://marketplace.visualstudio.com/items?itemName=Tobermory.es6-string-html) в [`.vscode/extensions.json`](../.vscode/extensions.json).
- Тег — только если содержимое литерала действительно на этом языке (разметка, SQL, генерируемый модуль, `@font-face` и т.п.); не для URL, путей, JSON и log-сообщений.
- В тестах — те же теги для фикстур (`writeFileSync`, `innerHTML`, …), если строка содержит код поддерживаемого языка.
- Многострочная разметка — отступы по вложенности тегов (табами).
- Однострочный литерал без переносов — отбивка не обязательна; комментарий `/* html */` / `/* xml */` / `/* sql */` / `/* css */` / `/* js */` всё равно нужен, если внутри разметка или код поддерживаемого языка.
- XML: объявление `<?xml …?>` — сразу после открывающей `` ` ``, без отступа в начале строки; дальше — обычные отступы.
- **Порядок атрибутов в HTML:** `class` — первым (если есть); затем остальные атрибуты **со значением** (`type`, `href`, `role`, `aria-*`, `datetime`, …); в конце — `data-*` и булевы атрибуты без значения (`hidden`, `disabled`, `defer`, …). Пример: `<button class="modal__close" type="button" aria-label="…" data-modal-close>`.

## CSS (BEM)

- Блоки хоста — `src/client/css/blocks/{block}.css`; общие слои — `common/` (`global.css`, `helpers.css`, `keyframes.css`, `fonts.generated.css`); CSS из core — `blocks/*.core.css` (БЭМ-блоки: `content`, `cookie-consent`, `editor`) и `common/*.core.css` (не-блоки: `global.core.css`, `forms.core.css`) — на хосте через symlink postinstall.
- **База тегов — `common/global.core.css`** (symlink postinstall, `@import` в `main.css` **перед** `common/global.css` — первым слоем): reboot-слой ([`global.core.css`](../client/css/common/global.core.css)) — `--scroll-behavior`/`--transition` + `prefers-reduced-motion`, `body { margin: 0; text-wrap: pretty }`, `p`/`ul, ol` с обнулёнными отступами, `h1`–`h6` с обнулёнными отступами и `text-wrap: balance`, `[hidden] { display: none !important }`; база — `a, button { color: inherit; text-decoration-thickness: from-font; text-decoration-skip-ink: none }`, `button { margin: 0; font: inherit; cursor: pointer; user-select: none }` (фон/паддинги/бордеры со скруглением хосты назначают сами), `img { display: block; max-width: 100%; height: auto }`, `picture, source { display: contents }`; слой хелперов `._visually-hidden`/`._separated`/`._separated-lg`/`._small` (отличия по хостам — переменные `--separated-margin`/`--separated-margin-lg`/`--small-font-size`/`--small-line-height`); `._separated`/`._separated-lg` — с `!important`, иначе внутренний ритм блока (`p:not(:first-child)`) перебивает микс. В `common/global.css` хоста (поздний слой) — только хостовое: шрифты, цвета, кегли, заголовки и вид кнопки; нормализация и `thickness`/`skip-ink` в хостовых слоях и классовых стилях не дублируются.
- **Подчёркивание ссылок и кнопок — только длинными свойствами `text-decoration-*`.** База `common/global.core.css` задаёт `text-decoration-thickness: from-font` и `text-decoration-skip-ink: none`, а линию не трогает (у `a` она приходит из UA). Сокращённое `text-decoration` вместе с линией сбрасывает `thickness` в `auto`, а `color` в `currentColor`, поэтому переопределение шортхандом в хостовом или классовом слое убирает толщину из шрифта и глушит переход по `text-decoration-color`. Переопределяй подчёркивание `text-decoration-line: none` / `underline`, стиль и цвет — `text-decoration-style` / `text-decoration-color`; сокращённое `text-decoration` не используется ни в core, ни в хосте. Biome **не** покрывает — [`tools/check-css-text-decoration.js`](../tools/check-css-text-decoration.js) в `lint-static-check`.
- **База полей ввода — `common/forms.core.css`** (opt-in: `@import` только хостами с формами, перед `common/global.css`): `input`/`select`/`textarea` — box-sizing, ширина, паддинги, обводки focus/`user-invalid`, placeholder, appearance-ресеты — и хелперы `._error`/`._required::after`. Отличия хоста — контракт `--input-font-family`/`--input-padding`/`--input-outline-color`/`--input-outline-focus-color`/`--input-outline-invalid-color` в `common/global.css` (локальные значения — на блоке, напр. `--input-padding` на `.select`); селекторы по полям в хостовых слоях не дублируются. `button` остаётся хостовым: `global.core.css` даёт нейтральную базу, `font-family`/фон/бордер назначает хост.
- **Блок `.content` — `blocks/content.core.css`**: только внутренняя стилизация (ритм, маркеры списков, отступы заголовков) и модификаторы внутреннего поведения `--prose`/`--poem`/`--centered`; отличия хоста — контракт переменных `--content-font-family`/`--content-font-size`/`--content-spacing`/`--content-heading-margin-bottom`/`--content-heading-margin-top`/`--content-poem-indent`/`--content-prose-text-align`. Свой файл `blocks/content.css` хосту не нужен; позиционирование узла в потоке — не атомарный хелпер, а **БЭМ-микс роли**: элемент родительского блока (`.layout__text`, `.layout__verse`, `class="content layout__text"`), правила живут в файле родителя. Карточка/обёртка — самостоятельный блок-микс (`card`). У `.content` внешних `margin` быть не может. См. также «Запрещено задавать у BEM-блока внешние отступы».
- **Порядок селекторов в файле:** сначала селекторы по тегам, затем классовые хелперы (`._*`), в конце — `@media`-блоки. Модификаторы блока, переопределяющие универсальные маркеры (например, эм-тире `--prose`/`--poem` поверх маркеров `ul li::before`), пишутся **ниже** при той же вложенности — равная специфичность, победу задаёт порядок источника.
- В `blocks/{block}.css` — **только классы своего блока**: `.block`, `.block__element`, `.block--modifier`. Скрытие — атрибут `hidden`: core- `[hidden] { display: none !important }` (global.core.css) перебивает авторский `display`, поштучные guards вида `.block[hidden]` не нужны.
- **Запрещено** голые селекторы по тегам (`html`, `body`, `a`, …) в `blocks/{block}.css`; глобальные переменные и типографика — в `common/global.css`. Показ/скрытие UI-блоков — атрибут `hidden` (SSR по умолчанию `hidden`, снятие — inline-script или client init), не custom property на `html`.
- **Запрещено** стилизовать один BEM-блок через класс другого: селекторы вида `.other-block .my-block__element`, `.inner-page__nav .nav__button`, `.promo .nav__button` — нельзя, даже если оба блока на одном узле.
- **Запрещено** писать элементы и модификаторы чужого блока в «чужом» файле: `.nav__button` — только в `nav.css`, `.inner-page__footer` — только в `inner-page.css`, `.inner-page__nav` — только в `inner-page.css`.
- Несколько блоков на одном узле (`class="nav inner-page__nav promo__nav"`) — каждый блок правится **только в своём файле**. Контекст родителя — через элементы **родительского** блока (`.inner-page`, `.inner-page__nav`), не через вложенные селекторы по чужим `__element`.
- Переиспользуемые блоки (`button`, `content`, …) — отдельный файл; оболочка задаёт только свои `__element`, внешний вид общего блока — в его файле (`.button` в `button.css`, не `.nav .button` в `nav.css`).
- **Запрещено** задавать у BEM-блока внешние отступы (`margin`) и позиционирование в потоке соседей; отступы от соседних блоков — через элементы родительского блока (`.layout__copyright`, `.content__note`, …) или хелперы (`._separated`, …).
- Блоки независимы — порядок `@import` блоков в entry (`main.css`, `manuscript.css`, …) **не должен влиять** на каскад; дополнительная проверка на прочность — **алфавитный** порядок `@import url("blocks/…")` / `@import url("…/blocks/…")` (имя файла без `.css`).
- **Единицы:** масштабируемые размеры — `rem` (от `font-size` на `html` или `:root`; для веб-страниц предпочитай `html`); **`html { font-size }` — только `px`** (корень rem, не переводить в rem); breakpoints в `@media` — `px` (rem в media queries считается от дефолтного root браузера, не от хостового `html`). **Нулевая длина — без единицы:** `0`, не `0px` / `0rem` (в т.ч. fallback в `var(…, 0)` и операнды `calc()`). Biome **не** покрывает — следи вручную.
- **Hex-цвета:** только полная запись `#rrggbb` или `#rrggbbaa`; **не** сокращать до `#rgb` / `#rgba` (`#ccc` → `#cccccc`, `#fff` → `#ffffff`). Named colors и `var(--…)` — без ограничений. Biome **не** покрывает — [`tools/check-css-hex.js`](../tools/check-css-hex.js) в `lint-static-check`.
- **Cookie-баннер → `[data-layout]`:** резерв места — `[data-layout]::after { height: var(--cookie-consent-reserve-height) }` ([`cookie-consent.core.css`](../client/css/blocks/cookie-consent.core.css)), **не** `padding-bottom` на scroll-контейнере: при `box-sizing: border-box` + `inset: 0` padding сжимает `clientHeight` и контент подскакивает. Атрибут `data-layout` — на scroll-контейнере хоста (flex-колонка или элемент с `overflow-y`), куда вставляется spacer: `.layout` (efiand.ru, aromachef.ru) или `.layout__main` (raskatov.efiand.ru). JS ([`cookie-consent/reserve.js`](../client/lib/cookie-consent/reserve.js)) пишет высоту баннера в `--cookie-consent-reserve-height` (`ResizeObserver` + `resize` + inline reveal). Без fallback у `var(...)` — пока var нет, `height` невалиден, spacer не появляется. Родной padding layout не трогаем.
- **Порядок свойств в declaration block:** Biome assist [`useSortedProperties`](https://biomejs.dev/assist/actions/use-sorted-properties/) — включён в [`biome.core.json`](../config/biome.core.json); порядок как у `stylelint-config-recess-order` (custom properties → layout → margin/padding → typography → interaction → background/border → transition/animation → nested rules). **Custom properties (`--*`):** внутри блока — **по алфавиту** имени (без `--`); идут первой группой вместе с recess-order. **`**/vendors/**` — без сортировки** (сторонний CSS). Автофикс — `npm run lint:fix`.
- Исключение: голые теги и псевдоклассы внутри **своего** элемента (`.promo__addition a`, `.tariffs__note:empty`) — допустимы.
- Разметку проверяет `posthtml-bem-linter` в интеграционных тестах хоста; правила файлов и селекторов — вручную при review.

## Архитектура site-core

- `common/` — код без Node-only зависимостей + SSR-шаблоны.
- `common/constants/` — модули только с константами (контракты вроде [`host-runtime-css.js`](../common/constants/host-runtime-css.js), [`cache-control.js`](../common/constants/cache-control.js)); появляется хотя бы одна функция — модуль в `common/lib/`.
- **Семейство модулей одной фичи — папкой по её имени:** [`common/lib/cookie-consent/parse.js`](../common/lib/cookie-consent/parse.js), [`client/lib/cookie-consent/storage.js`](../client/lib/cookie-consent/storage.js), константы той же фичи — [`common/constants/cookie-consent.js`](../common/constants/cookie-consent.js) (в имени файла слово из названия каталога не повторяется). Spec зеркалит путь: `test/lib/cookie-consent/parse.spec.js`.
- `server/` — серверная логика, npm runtime (mysql, typograf, …).
- `client/` — browser JS и CSS blocks.
- `types/` — JSDoc `.d.ts`.
- Импорты **внутри site-core**: `#core/common/*`, `#core/server/*`, `#core/client/*`, `#core/test-helpers/*`.
- Хосты импортируют те же `#core/…` specifiers через `package.json` `imports`.

## Архитектура SSR (хосты)

- `app/common/` — константы, утилиты без Node-only deps, HTML-шаблоны (`templates/`), статический контент страниц (`data/`).
- `app/server/` — маршруты (`routes/`), серверная логика (`lib/`). Node/npm-only утилиты — в `app/server/lib/`, не в `app/common/lib/`.
- `src/client/` — CSS (PostCSS, BEM в `css/blocks/`), клиентские entry (`entries/*.js`).
- Импорты хоста: `#common/*`, `#server/*`, `#client/*`; shared — `#core/*` (см. `package.json` → `imports`).
- Роуты — объекты с HTTP-методами; хендлер возвращает `{ page }` или `{ template, statusCode?, contentType? }`.
- Дефолты ответа — middleware в [`route-dispatcher.js`](../server/lib/route-dispatcher.js) (`createStandardRouteDispatcher`): `statusCode` 200, `contentType` `text/html; charset=utf-8`. Указывай только отличия.
- `{ page }` — HTML-страница: middleware вызывает `renderPage` и подставляет дефолтный `contentType` / `statusCode`.
- **Страница:** [`createRenderPage`](../common/templates/page.js) в core — `<html>`, `<head>`, assets, OG; [`renderFaviconLinks`](../common/templates/favicon-links.js); [`renderFontPreloads`](../common/templates/font-preloads.js); `<body>` + [`renderCookieConsent`](../common/templates/cookie-consent.js) + **`renderLayout` хоста**. Хост: `app/server/lib/app.js` — `createRenderPage({ renderLayout, … })`, `createApp`, export `renderPage`. `faviconPrefix` — в `createRenderPage` (дефолт) или в `renderPage({ faviconPrefix, … })`. `author` / `publishedTime` — из `getSiteConfig().author` и `LayoutData` (`name="author"`; для `ogType: "article"` — `article:author`, `article:published_time`, article `prefix`); `publishedTime` передаёт хост. При `articleWork` / `articleSeries` — JSON-LD и `article:publisher` через [`renderArticleHead`](../common/templates/article-work-schema.js); хост не дублирует схему в `headTemplate`. [`resolveSourcePublishedTime`](../common/lib/resolve-source-published-time.js) — опциональная утилита хоста (mtime файла в prod, не в core layout).
- **`renderLayout` хоста** — только разметка **внутри** `<body>` (обёртка `.layout`, nav и т.п.); **не** рендерит `<body>`, `<html>`, Metrika.
- **Favicon / PWA** (`public/`, одинаковый набор файлов у consumer-проектов): `favicon-96x96.png`, `favicon.svg`, `apple-touch-icon.png` (180×180), `site.webmanifest`. Пути — [`renderFaviconLinks`](../common/templates/favicon-links.js); префикс в `createRenderPage({ faviconPrefix })` (по умолчанию `''`; для зеркала с path-prefix — например `/manuscript`).
- **Шрифты:** исходники — `public/fonts/*.woff2` (в git хоста). [`site-core-postinstall`](../tools/postinstall.js) при наличии `.woff2` в `public/fonts` сканирует каталог, переименовывает в `{family-slug}-{weight}[-italic].woff2`, генерирует gitignored `src/client/css/common/fonts.generated.css` (`@font-face`) и `common/generated/fonts.js` (`export const fonts`) в **site-core**; без каталога или без `.woff2` — `fonts.generated.css` не создаётся, пустой `public/fonts/` не создаётся, устаревший файл удаляется; [`page.js`](../common/templates/page.js) импортирует массив → [`renderFontPreloads`](../common/templates/font-preloads.js). После добавления/замены файлов — `npm run postinstall` или `npm run build`. Override — `createRenderPage({ fonts: […] })` (тесты).
- CSS — BEM в `css/blocks/`; один файл на блок, без кросс-блочных селекторов — см. раздел «CSS (BEM)»; классы в разметке — `posthtml-bem-linter` в тестах хоста.
- Статика: `npm run build` (PostCSS → `public/bundles`, HTML → `tools/build-static-pages.js`).
- Dev: `npm run dev` (`site-core-dev` — dotenvx, nodemon и dev-server из site-core; `createApp` хоста подгружается динамически из `app/server/lib/app.js`).
- **Metrika и cookie-баннер:** SSR — [`renderCookieConsent`](../common/templates/cookie-consent.js) в `<body>` через [`createRenderPage`](../common/templates/page.js); «Настройки cookie» — хост: `data-cookie-consent-settings` (или [`renderCookieConsentSettingsControl`](../common/templates/cookie-consent-settings-control.js)); CSS — symlink `cookie-consent.core.css` в `src/client/css/blocks/` (postinstall) + `@import` в `main.css`; client — `configure-site.js` (`setSiteConfig` + [`initSiteClient`](../client/lib/init-site-client.js)); `main.js` — только `import '#common/configure-site.js'`; [`initYandexMetrika`](../client/lib/init-yandex-metrika.js) — basic через 3 с, full после «Принять»; prod `<script type="module">` — [`renderPageAssets`](../common/templates/page-assets.js) → [`renderClientEntryScript`](../common/templates/client-entry-script.js). Внешние скрипты — [`loadScript`](../client/lib/load-script.js).
- **`configure-site.js`:** side-effect init — в хосте: `app/server/lib/app.js` (`configure-site`, `setSiteConfig({ routes })`); client — `src/client/entries/main.js`. `port`/`host`/`routes` — [`getSiteConfig()`](../common/lib/site-config.js); порт только из `DEV_PORT` (dev) или `PORT` (preview/prod/systemd).
- **HTTP-сервер:** [`createHttpServer`](../server/lib/http-server.js) — `port?`, `renderPage`, `renderErrorPage`, `middleware?`; внутри — [`createStandardRouteDispatcher`](../server/lib/route-dispatcher.js) (`resolveRequest?`, [`resolvePathnamePrefix`](../server/lib/route-dispatcher.js) для path-зеркал). [`closeApp`](../server/lib/http-server.js), `getAppHost`, `waitForApp`; хостовый `app.js` — только `createApp`.

## Линтинг и типы

- Единый Biome-пресет: [`config/biome.core.json`](../config/biome.core.json) — и site-core, и хосты (`extends` только его). Хост: `biome.json` → `"extends": ["./node_modules/site-core/config/biome.core.json"]`.
- Пиши код по этому пресету; при конфликте соглашений — **сначала Biome**, затем правила проекта.
- `suspicious.noUntrustedLicenses` — **off** (на Biome 2.6 включилось само через `domains.project: "all"`): правило ругается на зависимости без поля `license` — на каждом хосте это git-зависимость `site-core`; `allow` матчит только разбираемые SPDX-идентификаторы, поэтому строка `tinymce` `SEE LICENSE IN license.md` не заглушается ни одним вариантом. Гигиену лицензий закрывают поля `license` в наших пакетах (`site-core` — `UNLICENSED`, `posthtml-bem-linter` — `MIT`); не включай правило обратно, пока не появится способ точечного исключения.
- Biome дополнительно к `preset: recommended`: `useArrowFunction: off` (объявления через `function`), `useFilenamingConvention` (kebab-case), `useNodejsImportProtocol`, `useImportType`, `useTemplate`, `noUselessStringConcat`, `useExponentiationOperator` (`**`), `useDestructuring`, `noVar`, `useConst`, `useBlockStatements`, `noConsole`, `useExportsLast`, `noDefaultExport`, `noUnusedImports`, `noUnusedVariables` и др. — см. [`biome.core.json`](../config/biome.core.json).
- Именование (`is*` / `has*`, `on*`, `*Element`, `render*`, UPPER_SNAKE vs camelCase у `export const`, запрет `btn`, `*Handler`, однобуквенных имён вне `i`/`j`/`k`, `_` для discard) Biome **не** покрывает — следи вручную по разделу «Именование».
- **Assist** (`biome check --write`, `npm run lint:fix`): `organizeImports` — алфавит specifiers в `import { … }`; `useSortedKeys` — алфавит ключей в объектных литералах и **JSON-конфигах** (`tsconfig.json`, `package.json`, `biome.json` и т.п.); `useSortedProperties` — порядок CSS-свойств (recess-order; **`**/vendors/**` исключены**). После правок — прогоняй `lint:fix`, иначе pre-commit/CI поймает расхождение (например, порядок ключей в `tsconfig.json`).
- **Hex в CSS** — полные 6-значные (`#cccccc`, не `#ccc`); Biome не покрывает — [`check-css-hex`](../tools/check-css-hex.js) в `lint-static-check`.
- **Подчёркивание в CSS** — только длинные `text-decoration-*`; Biome не покрывает — [`check-css-text-decoration`](../tools/check-css-text-decoration.js) в `lint-static-check`.
- **Временные файлы агента** — в `tmp/` корня репозитория; см. [`workflow.md`](workflow.md) («tmp/»); не в `tools/` и не в tracked-путях.
- **Порядок функций** — top-level `function` / `async function` по алфавиту и **пустая строка между соседними объявлениями** (перед `/**` следующей функции; JSDoc не отрывать от `function`); не в теле функций, не в шаблонах HTML/XML/SQL; проверка — [`tools/check-function-order.js`](../tools/check-function-order.js) (Biome не покрывает). **Роуты** (`**/routes/**`): хелперы — **после** `const`/`*Route`, перед `export { … }` (hoisting); среди хелперов — алфавит. Colocated `.d.ts`: `declare function` — тот же порядок, что `export { … }` в `.js` (если набор имён совпадает), иначе по алфавиту; там же.
- **Порядок констант** — UPPER_SNAKE-блоки top-level `const` до первой `function`; `declare const` в colocated `.d.ts` — по алфавиту; проверка — [`tools/check-const-order.js`](../tools/check-const-order.js) в `lint-static-check`.
- **Порядок типов** — `types/**/*.d.ts`, `src/types/**/*.d.ts`: объявления и поля object type / interface — по алфавиту (UTF-16 code unit, как Sort Lines в IDE); `types/index.d.ts` — reference path по алфавиту; проверка — [`tools/check-type-order.js`](../tools/check-type-order.js) в `lint-static-check`.
- Логирование — через [`log`](../common/lib/log.js), не `console.*` (кроме тестов, реализации `log`, CLI в `tools/*`; [`tools/lib/upgrade-github-actions.js`](../tools/lib/upgrade-github-actions.js) — `console.info` при обновлении actions).
- **Окончания строк** — LF и в индексе, и в checkout: [`.gitattributes`](../.gitattributes) (`* text=auto eol=lf`, `binary` для изображений/шрифтов/архивов). `end_of_line = lf` в `.editorconfig` — настройка редактора: без git-правила CRLF доезжает до индекса и остаётся в репозитории. Хост коммитит **свою копию** файла — см. [`workflow.md`](workflow.md) («Gitattributes»).

### Markdown

- Единый пресет — [`config/markdownlint.core.jsonc`](../config/markdownlint.core.jsonc) (`markdownlint-cli2`): его передаёт `--config` из [`tools/lib/lint-markdown.js`](../tools/lib/lint-markdown.js), поэтому хосту не нужны ни symlink, ни своя копия — линтер живёт в зависимости `site-core`. Хост точечно настраивается собственным `.markdownlint-cli2.jsonc` в корне: инструмент находит его сам и перекрывает правила по одному (правка в core не нужна).
- Правила: `default: true`; `MD004` — dash; `MD007` — indent 2; **`MD010` с `code_blocks: false`** — пример кода в документации живёт по конвенции языка-образца (JS — табы, `indentStyle: "tab"` в `biome.core.json`), чтобы скопированный в `app/*.js` блок не требовал переформатирования; проза и списки от табов по-прежнему чистятся. `MD012` — максимум 1 пустая строка; `MD013` — off (длинные строки в прозе и широкие таблицы — норма); `MD022` — 1/1; `MD024` — `siblings_only` (`### Added` повторяется в каждом релизе Keep a Changelog); `MD029` — ordered.
- Игнорирование — `gitignore: true`: чего Git не следит, то линтер не читает (`dist/`, `node_modules/`, `tmp/`, symlink `agents/site-core` в хосте). Плюс `ignores: [".serena/**"]` — служебные памяти Serena перегенерируются инструментом, их разметку авторы не контролируют. Собственный файл хоста объединяется с пресетом по одному правилу в `config`, а `ignores` **заменяет целиком**, поэтому [`tools/lib/lint-markdown.js`](../tools/lib/lint-markdown.js) повторяет список аргументами (`#.serena/**`): на командной строке его не переопределить.
- **Biome тоже форматирует markdown** — выравнивание колонок в таблицах: ширину ячейкам вручную не подгоняй, это работа `npm run lint:fix`. Code-fence Biome не трогает, поэтому табы в примерах доживают до `lint` и не ломают его (см. `MD010` выше); `.editorconfig` `[*.{md,yml}] indent_style = space, indent_size = 2` — соглашение редактора для прозы и списков, а не проверочный механизм.
- Редактор и CLI должны видеть один набор правил: `.vscode/settings.json` → `markdownlint.configFile` плюс `markdownlint.configPointer: "/config"` (пресет — файл опций `markdownlint-cli2`, правила лежат во вложенном объекте `config`), рекомендация расширения `davidanson.vscode-markdownlint` в `.vscode/extensions.json`. В хосте путь подставляется вложенный (`node_modules/site-core/config/…`) — см. `writeHostVscodeSettings`.

### Скрипты

|            | **site-core**                                                              | **хост**                                                                                                      |
| ---------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| type-check | `npm run type-check` (`ensure-generated-fonts` + `tsc -p ./tsconfig.json`) | `npm run type-check` → `site-core-type-check` ([`tools/type-check.js`](../tools/type-check.js), `resolveBin`) |
| lint       | `npm run lint` (markdown и типографика — проверка)                         | `npm run lint` → `site-core-lint`                                                                             |
| lint:fix   | `npm run lint:fix`                                                         | `npm run lint:fix` → `site-core-lint --write`                                                                 |

Оба `lint*` = `lint-static-check` + `biome check` + markdown + типографика (у `lint:fix` — `biome check --write`, `tools/lint-markdown.js --write` и типографика с `--write`). `lint-static-check` = `npm run type-check` + `check-function-order` + `check-const-order` + `check-type-order` + `check-rolldown-wasm-lockfile` (частично вырезанное npm wasm-поддерево rolldown в `package-lock.json`) + `check-css-hex` + `check-css-text-decoration`; на хосте — [`tools/lib/lint-static-check.js`](../tools/lib/lint-static-check.js) через `site-core-lint`. Markdown — [`tools/lib/lint-markdown.js`](../tools/lib/lint-markdown.js) по пресету [`config/markdownlint.core.jsonc`](../config/markdownlint.core.jsonc) (см. раздел «Markdown» выше). Типографика — [`tools/lib/check-typography.js`](../tools/lib/check-typography.js): тексты `app/` хоста сверяются с typograf (те же правила, что у `prepareText`) — «висячие» союзы/предлоги без неразрывного пробела, дефисы, кавычки; проверка работает в обеих ветках, в site-core пропускается (нет `app/`). `--write` пишет в исходник только замены равной длины с восстановимой позицией (обычный пробел → неразрывный, дефис → тире, `"..."` → «…»); остальное остаётся в репорте с пометкой `— только вручную`.

### Workflow

- **После правок** — `npm run lint:fix` в затронутом репозитории (site-core или хост): `lint-static-check` (type-check, check-function-order, check-const-order, check-type-order, check-rolldown-wasm-lockfile) + `biome check --write` + markdownlint с `--fix` + `check-typography --write` (тексты `app/`). Менялся узкий набор файлов — можно начать с `biome check --write` по этим путям, но **перед завершением задачи** всё равно полный `npm run lint` без ошибок.
- **Не завершай задачу с правками кода**, пока не прогнал `lint:fix` / `lint` — порядок функций, JSDoc, алфавит ключей в JSON и `organizeImports` легко пропустить при написании; pre-commit и CI поймают то же самое.
- **При изменении `"version"` в `package.json`** — в том же коммите выровнять корневое `"version"` и `packages[""].version` в `package-lock.json` (site-core и хосты, если поле есть); достаточно `npm install` без смены зависимостей или правка двух полей вручную. Если `"version"` уже поднята в рабочем дифе — релиз собирается, и пункт CHANGELOG **дописывается в секцию этой версии**, а не заводится заново (`## [Unreleased]` не создаём). Подробнее — [`workflow.md`](workflow.md) («Релиз site-core» → `CHANGELOG.md`, `package-lock.json`).
- CI и pre-commit — `npm run lint` / `npm run lint:fix` + `npm test` (см. [`workflow.md`](workflow.md)).

### Pre-commit

- **site-core:** `"pre-commit": ["lint:fix", "test"]` — hook ставит `@fastify/pre-commit` при `npm install` (штатный `install.js`).
- **Хост:** то же поле + скрипты `lint:fix` / `test`; hook — [`tools/lib/install-pre-commit.js`](../tools/lib/install-pre-commit.js) через `site-core-postinstall` (workaround для nested-пакета и `file:`-link). Отдельный `@fastify/pre-commit` в devDependencies **не нужен**. Эталон — [`config/package.host.example.json`](../config/package.host.example.json).

### TypeScript

- **`@ts-nocheck` — не ставить** (в том числе в тестах): подавление — точечный `// @ts-expect-error` с указанием причины над проблемной строкой; `@ts-ignore` не применять (он молчит, когда ошибка уже исчезла). Сначала — убрать саму причину: тип-привод через `unknown`, `assert.ok` для сужения `… | null`, аннотация параметра.
- [`types/index.d.ts`](../types/index.d.ts) — **entrypoint** типов: только `/// <reference path="…" />` на доменные `.d.ts`, **по алфавиту path**; в global-файлах без `export {}` и `import type`. Именованные типы для JS-модулей — здесь, не через `@typedef` в `.js`. В [`biome.core.json`](../config/biome.core.json) для `types/**/*.d.ts` отключён `noUnusedVariables`: LSP Biome (`domains.project`) не связывает global-типы с JSDoc в `.js`, CLI и `tsc` — ок.
- **`types/**/*.d.ts` (site-core) и `src/types/**/*.d.ts` (хост):** top-level `type` / `interface` / `namespace` / `declare const` — **по алфавиту** идентификаторов; поля object type / interface — **по алфавиту** (лексикографически по UTF-16 code unit, как Sort Lines в IDE; **не** `localeCompare`); имена параметров во вложенных function type не считаются. Проверка — [`check-type-order.js`](../tools/check-type-order.js) в `lint-static-check`.
- Хост в `tsconfig.json`: `extends` — [`config/tsconfig.base.json`](../config/tsconfig.base.json) + [`config/tsconfig.host.json`](../config/tsconfig.host.json); `include` — [README](../README.md); **не дублируй** `exclude` из `tsconfig.host.json`.

### Расширение типов хостом

Базовые SSR/роутинг-типы в core — **`interface`**, не `type` (`LayoutData`, `RouteParams`), без полей, специфичных для одного хоста.

Хост добавляет `src/types/view.d.ts` (и при необходимости `server.d.ts`); объявления в `src/types/` и поля объектных типов — **по алфавиту** (см. раздел «TypeScript» выше; на хосте проверяет тот же [`check-type-order.js`](../tools/check-type-order.js)):

```typescript
declare global {
	interface LayoutData {
		/** Пример host-only поля; у raskatov — `isManuscript`, у efiand — свои при необходимости */
		isFeatureEnabled?: boolean;
	}
}

export {};
```

TypeScript смержит декларации с core. То же для `RouteParams`, `CreateAppOptions` и т.п. — только дополнительные поля, без копирования базы.

### Конфигурация хоста

**`get*` / `set*`:** `get*` — только чтение, без побочных эффектов; `set*` — только запись, `void` (после патча — отдельный `get*`).

[`getSiteConfig`](../common/lib/site-config.js) / [`setSiteConfig`](../common/lib/site-config.js) — `author`, `baseHost` (хост задаёт в `configure-site.js`; `baseUrl` = `https://${baseHost}` вычисляется в сеттере), `email`, `isDev`, `projectDescription`, `projectTitle`, `privacyRevisionDate` (`SiteDatetimeInput`, тот же формат, что `date` в [`renderTimeTag`](../common/templates/time.js)), `pubDate`, `version`, `yandexMetrikaId` (prod-id в `configure-site.js`; `setSiteConfig` обнуляет в dev — Metrika и guard'ы опираются на `0`, без отдельных `isDev`-проверок), `publicPages` (`Set`), `staticPages` / `buildPages` (`Set`, вычисляются); init — `app/common/configure-site.js`

`og:site_name` в [`createRenderPage`](../common/templates/page.js) — `baseHost`, иначе `projectTitle`.

`isDev` / `port` / `host`: синхронизируются в [`setSiteConfig`](../common/lib/site-config.js) (runtime-поля — только на сервере); после `listen` — в [`createHttpServer`](../server/lib/http-server.js). Читаются через [`getSiteConfig()`](../common/lib/site-config.js). `isDev`: `process.env.DEV` / `window.DEV`; порт: `DEV_PORT` (dev), `PORT` (preview/prod). В `SiteConfigPatch` нет `isDev`, `port`, `host`, `baseUrl`.

`SERVICE_PAGES` в [`site-config.js`](../common/lib/site-config.js): `/__/404`, `/__/update`, `/404.html`. **`prebuildPublicPages: true`** (дефолт) — `staticPages` = `publicPages` + service pages из `routes`; **`buildPages`** = `staticPages` + `/sitemap.xml` (статические сайты). **`prebuildPublicPages: false`** — SSR-хост: `staticPages` / `buildPages` только service pages ∩ `routes` (aromachef: `/__/404`, `/__/update`); `publicPages` — каталог URL для sitemap/integration, без prebuild HTML.

`setSiteConfig`: скаляры — merge через `Object.assign`; `routes` — **замена** `publicPages` из ключей (без `/__/…`, `/sitemap.xml`, путей с `.`); `publicPages` — **доливка** в `Set` (без дублей); `staticPages` / `buildPages` — см. `prebuildPublicPages` выше.

Хост: side-effect `app/common/configure-site.js` — скаляры; `app/server/lib/app.js` — `setSiteConfig({ routes })`. Порт: `DEV_PORT` в dev (`site-core-dev`), `PORT` в preview (`site-core-dev --preview`) и prod/systemd; `host` = `http://localhost:{port}`. `createHttpServer({ renderPage, renderErrorPage, port?, middleware? })` — dispatch из конфига. [`createDevMiddleware`](../server/lib/dev-middleware.js) резолвит статику `public/` по расширению пути, но сначала пропускает диспатчеру всё, что объявлено в `routes`: собранный `/404.html` иначе затенял бы живой рендер — и в dev, и на время `buildStaticPages`, который берёт страницы этим же сервером.

[`renderDocumentTitle`](../common/templates/document-title.js) — `parts.filter(Boolean)` + `projectTitle` из `getSiteConfig()`, разделитель `|`; пустой `parts` → только project title.

### Colocated `.d.ts` (subpath-импорты)

Для **каждого export-модуля** в `common/`, `server/`, `client/`, `test-helpers/`, который хост импортирует как `#core/…` или `site-core/…`, — **`.d.ts` рядом с `.js`** (не в `types/`). Global-типы (`LogLevel`, `RouteParams`, …) — в `types/` + `/// <reference />` в colocated-файле.

| Элемент                | Правило                                                                                                                                                                                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Именование             | то же имя, что у `.js`: `cookie-consent.js` → `cookie-consent.d.ts`                                                                                                                                                                               |
| Global-типы            | `/// <reference path="…/types/index.d.ts" />` в начале, если нужны типы из `types/`                                                                                                                                                               |
| Функции                | `declare function fn(params): Return;` — по алфавиту; если набор совпадает с `export { … }` в `.js`, порядок declare = export. Проверка — [`check-function-order.js`](../tools/check-function-order.js)                                           |
| Константы              | `declare const NAME: Type;` — **по алфавиту**; проверка — [`check-const-order.js`](../tools/check-const-order.js)                                                                                                                                 |
| Экспорт                | `export { … }` в конце — как в colocated `.js`; имена **по алфавиту**; без inline `export function` / `export declare const`                                                                                                                      |
| Global-типы в `types/` | без `export` — только `/// <reference />`; см. [`types/index.d.ts`](../types/index.d.ts)                                                                                                                                                          |
| Примеры                | [`tools/lib/build-static-pages.d.ts`](../tools/lib/build-static-pages.d.ts), [`common/templates/cookie-consent.d.ts`](../common/templates/cookie-consent.d.ts), [`common/templates/mailto-privacy.d.ts`](../common/templates/mailto-privacy.d.ts) |
