# site-core

[![CI](https://github.com/efiand/site-core/actions/workflows/ci.yml/badge.svg)](https://github.com/efiand/site-core/actions/workflows/ci.yml)
[![docs](https://img.shields.io/badge/docs-GitHub%20Pages-blue)](https://efiand.github.io/site-core)

Shared-библиотека для vanilla JS MPA/fullstack consumer-проектов (отдельный git-репозиторий на каждый сайт).

## Документация

| Раздел                                         | Описание                                   |
| ---------------------------------------------- | ------------------------------------------ |
| [Миграция consumer-проекта](docs/migration.md) | пошаговый перенос сайта на site-core       |
| [Архитектура](docs/architecture.md)            | слои пакета, SSR, client, Metrika, статика |
| [Changelog](CHANGELOG.md)                      | история версий                             |

На [GitHub Pages](https://efiand.github.io/site-core): `/docs/migration`, `/docs/architecture`, `/CHANGELOG`.

## Подключение

**Локально:**

```json
"dependencies": {
  "site-core": "file:../site-core"
}
```

**CI / production** (предпочитаемый pin — npm `github:` shorthand):

```json
"site-core": "github:<org>/site-core#1.0.0"
```

Эквивалент `git+https://github.com/<org>/site-core.git#1.0.0`; `site-core-upgrade` понимает оба формата. Эталон pin в [`config/package.host.example.json`](config/package.host.example.json) (`dependencies.site-core`): его отметка равна `"version"` ядра — пример едет тем же релизным коммитом, равенство проверяет [`tools/check-example-pin.js`](tools/check-example-pin.js).

## Импорты

| Namespace        | Назначение                          |
| ---------------- | ----------------------------------- |
| `#core/common/*` | shared common (log, templates, …)   |
| `#core/server/*` | shared server (db, auth helpers, …) |
| `#core/client/*` | shared client (forms, metrika, …)   |

В `package.json` хоста:

```json
"#core/common/*": "site-core/common/*",
"#core/server/*": "site-core/server/*",
"#core/client/*": "site-core/client/*"
```

Browser dev: importmap `#core/` → `/core/` + static middleware.

## Типы

Entrypoint — [`types/index.d.ts`](types/index.d.ts): только `/// <reference path="…" />` на доменные файлы (**по алфавиту**); без `export {}` / `import type` в global-файлах.

**В `tsconfig.json` хоста:**

```json
"include": [
  "app/**/*.js",
  "src/**/*.js",
  "test/**/*.js",
  "tools/**/*.js",
  "node_modules/site-core/types/index.d.ts"
]
```

`exclude` для JS core — см. `config/tsconfig.host.json`. Дополнительный `"src/types/**/*.d.ts"` — доменные типы хоста.

| Файл                                               | Содержание                                    |
| -------------------------------------------------- | --------------------------------------------- |
| `index.d.ts`                                       | entrypoint (`/// <reference />`, по алфавиту) |
| `global.d.ts`                                      | `Window`, `ProcessEnv`                        |
| `server.d.ts`                                      | `Route*`, `CreateAppOptions`, cookies, DB     |
| `view.d.ts`                                        | `LayoutData`                                  |
| `tools.d.ts`                                       | `BuildStaticPagesOptions`, `onPageBuilt`      |
| `metrika.d.ts`                                     | Yandex Metrika                                |
| `log.d.ts`, `url.d.ts`, `npm.d.ts`, `sitemap.d.ts` | утилиты                                       |
| `toolchain.d.ts`, `hyphen.d.ts`                    | module shims                                  |

Subpath-импорты (`site-core/tools/…`, `#core/common/templates/…`) — **colocated `.d.ts` рядом с `.js`**:

| Элемент     | Правило                                                              |
| ----------- | -------------------------------------------------------------------- |
| Функции     | `export function fn(…): Return;`                                     |
| Константы   | `export declare const NAME: Type;` (не `export const` — Biome parse) |
| Global-типы | `/// <reference path="…/types/index.d.ts" />` при необходимости      |

Примеры: [`tools/lib/build-static-pages.d.ts`](tools/lib/build-static-pages.d.ts), [`common/templates/cookie-consent.d.ts`](common/templates/cookie-consent.d.ts), [`common/templates/mailto-privacy.d.ts`](common/templates/mailto-privacy.d.ts).

## Biome

Один пресет [`config/biome.core.json`](config/biome.core.json) для site-core и хостов (`"extends": ["./node_modules/site-core/config/biome.core.json"]`). VS Code: postinstall пишет `.vscode/settings.json` хоста из [`.vscode/settings.json`](.vscode/settings.json) с путями `biome.lsp.bin` на nested Biome.

## AGENTS.md и postinstall

После `npm install` в хосте:

```json
"postinstall": "site-core-postinstall"
```

`site-core-postinstall` ([`tools/postinstall.js`](tools/postinstall.js)):

1. Symlink `agents/site-core`, `.editorconfig`, `.vscode/extensions.json` → `node_modules/site-core/`; `.vscode/settings.json` — копия core с путями `biome.lsp.bin` для хоста.
2. [`ensureHostRuntimeDeps`](tools/postinstall.js) — symlink `src/client/css/blocks/cookie-consent.core.css` и генерация шрифтов (см. ниже).
3. Git pre-commit hook для **хоста** — [`tools/lib/install-pre-commit.js`](tools/lib/install-pre-commit.js); при `file:../site-core` штатный `install.js` `@fastify/pre-commit` ставит hook не в тот `.git`.

**Runtime-артефакты хоста** (шрифты, cookie-consent) — [`ensureHostRuntimeDeps`](tools/postinstall.js): вызывается из postinstall и автоматически перед `import` app в [`load-create-app.js`](tools/lib/load-create-app.js) (`site-core-dev`, `site-core-build`). Сканирует `public/fonts/*.woff2`, переименовывает в `{family-slug}-{weight}[-italic].woff2`, пишет gitignored `src/client/css/common/fonts.generated.css` (хост) и `common/generated/fonts.js` (site-core; preload через import в [`page.js`](common/templates/page.js)). Сборка хоста — bin **`site-core-build`** (rolldown + postcss при `rolldown.config.js`, затем static pages).

Перегенерация шрифтов вручную: `npm run postinstall` или `node node_modules/site-core/tools/ensure-generated-fonts.js`.

Shared-конвенции агентов — каталог [`agents/`](agents/) с тонким входом [`AGENTS.md`](AGENTS.md) в корне (Qoder подхватывает его автоматически). В хосте: junction `agents/site-core/` → shared-конвенции; `AGENTS.md` хоста коммитится — роутер на `agents/site-core/` + host-only правила в `agents/` хоста.

`.gitignore` хоста, env и CI — см. раздел [«Файлы конфигурации хоста»](#файлы-конфигурации-хоста)`.

## Файлы конфигурации хоста

Git **не** импортирует внешние файлы — эталоны лежат в [`config/`](config/), в репозиторий хоста переносятся **вручную** (синхронизация при обновлении site-core).

| Эталон в core                                                          | На хосте                   | Что сделать                                                                                                                                                                                                                                                                                                |
| ---------------------------------------------------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`config/gitignore.host.example`](config/gitignore.host.example)       | `.gitignore`               | Скопировать общий блок (строки по алфавиту). Host-only паттерны — **в конце** файла, тоже по алфавиту. Уже в примере: `.editorconfig`, `.vscode/*`, `agents/site-core` (junction/postinstall — не коммитить).                                                                                              |
| [`config/env.example`](config/env.example)                             | `.env.example` + `.env`    | В git — `.env.example` (можно взять за основу core + переменные деплоя хоста). `.env` — локально, **не коммитить**. `DEV_PORT` / `PORT` — для `site-core-dev` и prod.                                                                                                                                      |
| [`config/ci.host.example.yml`](config/ci.host.example.yml)             | `.github/workflows/ci.yml` | **Шаг 3** миграции: заменить self-contained `ci.yml` на thin caller с `uses: <org>/site-core/.github/workflows/….yml@X.Y.Z`. До релиза core — свой локальный workflow.                                                                                                                                     |
| [`config/package.host.example.json`](config/package.host.example.json) | `package.json`             | Поле `"pre-commit": ["lint:fix", "test"]` + скрипты `lint` / `lint:fix` / `test` / `postinstall`. Отдельная зависимость `@fastify/pre-commit` **не нужна** — hook ставит `site-core-postinstall`.                                                                                                          |
| [`config/nginx.host.example.conf`](config/nginx.host.example.conf)     | `tools/prod/main.conf`     | Эталон static-деплоя за nginx: `location ^~ /__` + `error_page`, `location = /sw.js` без кеша (иначе `max-age` из общего JS-location задерживает релиз), явное повторение заголовков безопасности внутри location. Деплой nginx **не** перезапускает — после правки вручную `nginx -t && nginx -s reload`. |

Дополнительно (по необходимости): [`configure-site.host.example.js`](config/configure-site.host.example.js), [`view.host.example.d.ts`](config/view.host.example.d.ts) — стартовые заготовки для `configure-site` и `src/types/`.

После `npm install` junction-файлы (`.editorconfig`, `agents/site-core`, `.vscode/extensions.json`) и сгенерированный `.vscode/settings.json` подтягивает `site-core-postinstall` — их **не** копируют из таблицы выше.

## GitHub Actions (reusable workflows)

Workflow-файлы — в [`site-core/.github/workflows/`](.github/workflows/). **Запуск только на раннерах GitHub**; сервер хостинга получает готовый artifact (scp) и переключает `current` по ssh — см. [`AGENTS.md`](AGENTS.md).

| Workflow                     | Назначение                                    |
| ---------------------------- | --------------------------------------------- |
| `host-ci.yml`                | lint + test + upload-artifact                 |
| `deploy-github-pages.yml`    | artifact → GitHub Pages (официальные actions) |
| `deploy-static-releases.yml` | artifact → scp → ssh (`current` на VPS)       |

Шаблон caller для хоста — [`config/ci.host.example.yml`](config/ci.host.example.yml).

**До шага 3** (git pin site-core) хост использует локальный self-contained `ci.yml`. **Шаг 3:** заменить на `uses: <org>/site-core/.github/workflows/….yml@X.Y.Z` — см. `AGENTS.md`.

**Релиз site-core:** bump `version` в `package.json`, секция в [`CHANGELOG.md`](CHANGELOG.md), push в `main` — job `release` создаёт tag и GitHub Release (tag уже есть — skip).

**Consumer-проекты (CI/deploy):** deploy **по умолчанию** после CI; opt-out в commit message — **`[no-deploy]`**, **`[WIP]`** (только deploy); **`[skip`** — весь workflow. Таблица и `if:` — [`AGENTS.md`](AGENTS.md).

## Cache busting

`buildAssetQuery(hostVersion)` из `#core/common/lib/asset-version.js` → `?v=N&core=X.Y.Z`.

## Yandex Metrika и cookie-баннер

| Слой   | Модуль                                                                                                        | Назначение                                                                                                                                                                                                |
| ------ | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SSR    | [`renderCookieConsent`](common/templates/cookie-consent.js)                                                   | cookie-баннер; excluded paths — [`cookie-consent/excluded-path.js`](common/lib/cookie-consent/excluded-path.js); Metrika guard — [`shouldIncludeYandexMetrika`](common/lib/yandex-metrika-guard.js)       |
| SSR    | [`renderCookieConsentSettingsControl`](common/templates/cookie-consent-settings-control.js)                   | опционально: кнопка «Настройки cookie» с `data-cookie-consent-settings` (хост может разметить сам)                                                                                                        |
| SSR    | [`renderClientEntryScript`](common/templates/client-entry-script.js)                                          | prod `<script type="module" src="…/main.js">`; dev — `/client/entries/main.js`; без `/__*`                                                                                                                |
| Client | [`initSiteClient`](client/lib/init-site-client.js) → [`initCookieConsent`](client/lib/cookie-consent/init.js) | баннер, first-party cookie согласия, [`initYandexMetrika`](client/lib/init-yandex-metrika.js) (basic через 3 с; full после «Принять»; downgrade после «Отклонить»); bind `[data-cookie-consent-settings]` |
| Client | [`loadScript`](client/lib/load-script.js)                                                                     | однократная загрузка внешнего `<script>` по URL                                                                                                                                                           |
| CSS    | [`cookie-consent.core.css`](client/css/blocks/cookie-consent.core.css)                                        | symlink в хост `src/client/css/blocks/cookie-consent.core.css` через postinstall; `@import` в `main.css`                                                                                                  |
| Config | [`getSiteConfig`](common/lib/site-config.js) / [`setSiteConfig`](common/lib/site-config.js)                   | `yandexMetrikaId` обнуляется в dev; `initSiteClient()` в `configure-site.js` после `setSiteConfig`                                                                                                        |

На `/__*` — без баннера и без client entry. SSR noscript Metrika **не используем**.

## `buildStaticPages`

Статическая генерация HTML — bin **`site-core-build-static-pages`** (в `npm run build` хоста):

```json
"build": "... && site-core-build-static-pages"
```

`createApp` подгружается из `app/server/lib/app.js` (или `SITE_CORE_APP`) через `process.cwd()` — как у `site-core-dev`.

Программно: `import { buildStaticPages } from 'site-core/tools/build-static-pages.js'` + `{ createApp }`.

| Опция          | Назначение                                                                                                                                                    |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createApp`    | app-фабрика хоста                                                                                                                                             |
| `onPageBuilt?` | Колбэк после каждой страницы. **По умолчанию** — `console.info(\`Страница ${url} сгенерирована.\`)`. Итог`✅ Всего сгенерировано страниц: N` — всегда из core |

`host`, `pages` (`getSiteConfig().buildPages`), `waitForApp`, `closeApp` — из site-core.

После записи страниц [`pruneStalePages`](tools/lib/prune-stale-pages.js) снимает `index.html` прежней сборки (вне текущего `buildPages`) и освободившиеся каталоги — в `./public` и `./app/__`. Другие имена (`bundles`, шрифты, картинки, манифесты, `robots.txt`) не трогаются: сборка их не пишет.

Типы: [`types/tools.d.ts`](types/tools.d.ts) (globals подтягиваются через [`tools/lib/build-static-pages.d.ts`](tools/lib/build-static-pages.d.ts) при импорте из `node_modules/site-core` — отдельный reference в хосте не нужен).

## Env

Переменные окружения — см. [`config/env.example`](config/env.example) и раздел [«Файлы конфигурации хоста»](#файлы-конфигурации-хоста).

## Scripts (bin)

| Bin                            | Назначение                                                                                                                               |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `site-core-dev`                | dev/preview: dotenvx + nodemon + dev-middleware; `createApp` из `app/server/lib/app.js`                                                  |
| `site-core-run`                | toolchain CLI (rolldown, postcss, dotenvx, node…) в cwd хоста                                                                            |
| `site-core-lint`               | `lint-static-check` + biome + типографика `app/` в cwd хоста (`--write` — автофикс безопасных замен)                                     |
| `site-core-type-check`         | tsc в cwd хоста                                                                                                                          |
| `site-core-postinstall`        | symlink dev-конфига + генерация шрифтов хоста                                                                                            |
| `site-core-build-static-pages` | HTML из `getSiteConfig().buildPages` через running app (`SITE_CORE_APP`, cwd хоста)                                                      |
| `site-core-build-vendors`      | tinymce vendors (Tier 2)                                                                                                                 |
| `site-core-dump`               | DB dump CLI (Tier 2)                                                                                                                     |
| `site-core-upgrade`            | `npm run upgrade` — bump git pin `site-core` + reusable `uses:@tag`, registry deps, browserslist, rolldown wasm lockfile, GitHub Actions |

При `"site-core": "file:../site-core"` toolchain-пакеты не hoisting-ятся в хост — в тестах хоста: `site-core-run node --import site-core/tools/register-vendors.js --test …`.

## Разработка site-core

```bash
npm install
npm run lint
npm test
npm run build    # dist/ для GitHub Pages
npm run upgrade   # deps + .github/workflows/ site-core
```

## Changelog

См. [CHANGELOG.md](CHANGELOG.md) (локальный файл; на [GitHub Pages](https://efiand.github.io/site-core/CHANGELOG) — тот же путь).
