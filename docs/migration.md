# Миграция consumer-проекта на site-core

Пошаговый перенос сайта на shared-пакет. Шаги можно проходить **частями**; после каждого — `npm run lint:fix`.

| Шаг                   | Что сделать                                                                                                                                                                                                                                |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Зависимость           | `"site-core": "file:../site-core"`, импорты `#core/*`, bin `site-core-lint` / `site-core-run` / `site-core-dev`                                                                                                                            |
| Biome                 | `biome.json` → `"extends": ["./node_modules/site-core/config/biome.core.json"]`                                                                                                                                                            |
| Markdownlint          | настраивать не нужно: пресет приезжает с `site-core-lint`, служебные `.serena/**` обходятся; переопределение по одному правилу — `.markdownlint-cli2.jsonc` в корне хоста (коммитится), но его `ignores` заменяет список пресета целиком   |
| Git-атрибуты          | `.gitattributes` в корне хоста — копия `.gitattributes` из `node_modules/site-core` (`* text=auto eol=lf`); коммитится, затем разовый `git add --renormalize .`                                                                            |
| Экспорты              | Все модули — `export { … }` в конце файла, имена по алфавиту                                                                                                                                                                               |
| site-config           | `configure-site.js` + `setSiteConfig({ routes })` в `app/server/lib/app.js`; client — `src/client/entries/main.js`                                                                                                                         |
| app factory           | Тонкий `app.js` через [`createHostApp`](server/lib/create-host-app.js) + [`createRenderPage`](common/templates/page.js); эталон — [`config/app.host.example.js`](../config/app.host.example.js)                                            |
| dev                   | `"dev": "site-core-dev"`, `"preview": "site-core-dev --preview"`; `DEV_PORT` / `PORT` в `.env` или CI; `createApp` — динамический import `app/server/lib/app.js` (`SITE_CORE_APP`); `app/server/main.js` / `src/server/main.js` не нужны   |
| package.json (legacy) | Удалить `"main"`, `"name"` (см. [`config/package.host.example.json`](../config/package.host.example.json)); удалить `app/server/main.js`                                                                                                   |
| postinstall           | `"postinstall": "site-core-postinstall"` — symlink dev-конфига + шрифты + pre-commit hook; `.gitignore` — по [`config/gitignore.host.example`](../config/gitignore.host.example)                                                           |
| pre-commit            | `"pre-commit": ["lint:fix", "test"]` в `package.json`; отдельная зависимость `@fastify/pre-commit` **не нужна**                                                                                                                            |
| CI (шаг 3)            | Reusable `host-ci.yml` — [`config/ci.host.example.yml`](../config/ci.host.example.yml); pin `"site-core": "github:<org>/site-core#X.Y.Z"`; в корне — `.nvmrc` с версией Node.js (её читает `setup-node`)                                   |
| Прод (nginx)          | `tools/prod/main.conf` хоста — по [`config/nginx.host.example.conf`](../config/nginx.host.example.conf): `location = /sw.js` без кеша, заголовки безопасности внутри `location ^~ /__`; после правки вручную `nginx -t && nginx -s reload` |
| Релиз site-core       | bump `version` в `package.json` + push в `main` — job `release` в CI site-core                                                                                                                                                             |
| Документация (шаг 3)  | В README consumer-проекта — одна ссылка на [документацию site-core](https://efiand.github.io/site-core); без дубля CLI/imports/postinstall                                                                                                 |

## Эталоны в site-core

| Эталон                                                                              | Назначение                                                           |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| [`config/package.host.example.json`](../config/package.host.example.json)           | `package.json` хоста: scripts, pre-commit, pin site-core             |
| [`config/gitignore.host.example`](../config/gitignore.host.example)                 | `.gitignore` хоста                                                   |
| [`.gitattributes`](../.gitattributes)                                               | `.gitattributes` хоста: LF в индексе и в checkout (копия без правок) |
| [`config/env.example`](../config/env.example)                                       | `.env.example`                                                       |
| [`config/ci.host.example.yml`](../config/ci.host.example.yml)                       | thin caller CI (шаг 3)                                               |
| [`config/nginx.host.example.conf`](../config/nginx.host.example.conf)               | `tools/prod/main.conf` хоста (static deploy)                         |
| [`config/configure-site.host.example.js`](../config/configure-site.host.example.js) | стартовый `configure-site.js`                                        |
| [`config/view.host.example.d.ts`](../config/view.host.example.d.ts)                 | расширение типов хоста                                               |

До шага 3 (git pin site-core) хост держит **self-contained** `.github/workflows/ci.yml`. После публикации site-core — caller с `uses: <org>/site-core/.github/workflows/….yml@X.Y.Z`.

## Подключение site-core

**Локально:**

```json
"dependencies": {
  "site-core": "file:../site-core"
}
```

**CI / production:**

```json
"site-core": "github:<org>/site-core#X.Y.Z"
```

См. также [README](../README.md) — импорты `#core/*`, типы, postinstall, Metrika.

## Admin + MySQL host

Для хостов с админкой (`/admin/*`), JWT и кешем страниц:

```js
import { createStandardRouteDispatcher } from '#core/server/lib/route-dispatcher.js';
import { verifyAuthToken } from '#core/server/lib/auth.js';

createStandardRouteDispatcher({
	hasPagesCache: true,
	isJwtAuth: true,
	renderPage,
	renderErrorPage,
});
```

- **`prebuildPublicPages: false`** в `configure-site.js` — в build только `/__/404` и `/__/update` (nginx `error_page`); главная, sitemap и остальное — SSR (с pages cache).
- **`isJwtAuth`** — cookie `authToken` + `AUTH_SECRET`; неавторизованных с `/admin/*` (кроме `/admin/auth`) редиректит на `/admin/auth`. POST `/admin/auth` — [`authenticateAdmin`](../server/lib/auth.js) (`AUTH_LOGIN`, `AUTH_HASH`, `AUTH_SECRET` из env); host-роут только мапит `{ error: 'login' | 'password' }` на тексты формы.
- **`hasPagesCache`** — canonical GET и fragment-запросы (`?fragment` / POST `fragment`) кешируются через [`pages-cache.js`](../server/lib/pages-cache.js); админка и авторизованные запросы — без кеша.
- **Admin layout** — host-only (`app/common/templates/layout-admin.js`); в `createRenderPage` — `resolveRenderLayout` и `shouldRenderCookieConsent`:

```js
createRenderPage({
	adminPathnamePrefix: '/admin',
	renderLayout,
	resolveRenderLayout: (pathname) => (pathname.startsWith('/admin') ? renderLayoutAdmin : renderLayout),
	shouldRenderCookieConsent: (pathname) => !pathname.startsWith('/admin'),
});
```

- **`createHostApp`** — JWT, pages cache, dev picture-proxy; `closeApp` всегда вызывает идемпотентный `closeDbPool` (pool в [`db.js`](../server/lib/db.js) создаётся лениво):

```js
const { closeApp, createApp, getAppHost, waitForApp } = createHostApp({
	hasPagesCache: true,
	isJwtAuth: true,
	isPictureProxy: true,
	renderErrorPage: (statusCode, message) => renderErrorPage(`Ошибка ${statusCode}`, message),
	renderPage,
});
```

- **MySQL dump** — `site-core-dump table1 table2 …` (upload на Yandex.Disk при `yandexDiskAppName` + `YADISK_TOKEN`).

## Editor + vendors

Три фазы сборки (как в aromachef):

| Фаза        | Команда                                     | Результат                               |
| ----------- | ------------------------------------------- | --------------------------------------- |
| Vendors     | `site-core-build-vendors` (в `postinstall`) | `public/vendors/tinymce.js`, oxide skin |
| App bundles | `site-core-build`                           | `public/bundles/*`                      |
| Dev         | `site-core-dev`                             | importmap, vendors из `public/vendors/` |

В `configure-site.js`:

```js
setSiteConfig({
	editorContentCssDev: '/client/css/main.css',
	editorContentCssProd: '/bundles/main.css',
	yandexDiskAppName: 'my-app',
});
```

Postinstall создаёт symlinks на `editor.core.css` и `cookie-consent.core.css`. **Design tokens** (`--editor-*`) задаёт хост на `:root` (например в `admin.css`); core-стили только потребляют `var(...)`:

```css
:root {
	--editor-border-color: var(--color-green);
	--editor-toolbar-bg: var(--color-lavender);
	--editor-radius: 4px;
}
```

Блок `.content` — полностью на хосте (`src/client/css/blocks/content.css`); типографика и отступы списков/абзацев — доменные.

**Petite-vue** и [`hydrate`](src/client/lib/hydrate.js) — только на хосте (например комментарии); в core нет зависимости `petite-vue`.

Client-компоненты core (`filePicker`, `passwordInput`, `modal`, …) **не привязаны к BEM-классам в JS** — состояние и обработчики через `data-*` / `aria-*`; в SSR/разметке компонента — **и** `data-*`, **и** BEM-классы блока хоста. Стили на хосте — по BEM (`.modal__close`), состояние — селектором «блок + data» (`.modal[data-modal-open]`), не голым `[data-modal-close]`.

| Компонент       | JS выставляет                                 | Стилизация на хосте                                                              |
| --------------- | --------------------------------------------- | -------------------------------------------------------------------------------- |
| `filePicker`    | `data-has-preview`, `--preview-image`         | `.image-picker[data-has-preview]`, `background-image: var(--preview-image)`      |
| `passwordInput` | `aria-pressed` на кнопке                      | `.password-input__button[aria-pressed="true"]`                                   |
| `modal`         | `data-modal-open`, `data-modal-full-width`, … | `.modal`, `.modal__inner`, `.modal__close`; открытие — `.modal[data-modal-open]` |

Обработка изображений — `createImageProcessor` в core; доменные variants (`@1x`, crop) — в хосте (`resolveVariants`, `resolveOutputPath`). CLI: `site-core-images --src tmp/recipe --dir recipe`.

## Metrika + cookie consent

Metrika — только через client init: `initSiteClient()` → cookie consent → `initYandexMetrika`. SSR-snippet Metrika в хосте **не нужен**. Политика §7 должна соответствовать гибридной схеме core (basic через ~3 с, full после «Принять»).
