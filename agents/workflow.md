# Workflow и документация

## Git и документация

- **Не выполняй `git add`, `git commit`, `git push`** без явной просьбы пользователя.
- Пользователь сам индексирует и коммитит изменения (в т.ч. через UI).
- `git status`, `git diff`, `git log` — только для диагностики, без изменения индекса и без коммитов.
- Коммиты и PR — только по явной просьбе пользователя.
- Не создавай markdown-файлы и прочую документацию, если пользователь не просил.

## tmp/ (временные файлы)

Одноразовые скрипты, черновики и промежуточные артефакты — **только** в `tmp/` **корня того репозитория**, где идёт работа (site-core или хост), не в `tools/` и не с префиксом `_` в tracked-путях.

- `tmp/` — в `.gitignore` каждого репозитория: в site-core — `tmp/*` + `!tmp/README.md`; в git — только [`tmp/README.md`](tmp/README.md) (описание каталога). **Хост:** тот же подход — в `.gitignore` хоста строки `*tmp*` и `tmp` из эталона [`config/gitignore.host.example`](config/gitignore.host.example); `tmp/README.md` хоста коммитится.
- **Biome** — `!tmp` в `files.includes` [`config/biome.core.json`](config/biome.core.json) (хост наследует через `extends`).
- **TypeScript** — `tmp` в `exclude` [`config/tsconfig.base.json`](config/tsconfig.base.json) и [`config/tsconfig.host.json`](config/tsconfig.host.json).
- После задачи временные файлы удаляй; pre-commit и CI их не lint'ят и не type-check'ят.

## Serena (MCP)

Serena — MCP-сервер семантической навигации по коду (LSP-символы, ссылки, implementations, диагностики) и точечного редактирования по символам. Конфигурация — user-level MCP IDE (вне репозитория); в `site-core` и хостах serena не настраивается кодом.

- Навигация по незнакомому коду и крупным модулям — `find_symbol` / `get_symbols_overview` / `find_referencing_symbols` / `find_implementations` вместо чтения целых файлов.
- Правки — `replace_symbol_body` / `insert_after_symbol` / `insert_before_symbol` (по символу, а не полная перегенерация файла); текст — `replace_content` / `replace_in_files`.
- Диагностика — `get_diagnostics_for_file`; переименование — `rename_symbol`; удаление — `safe_delete_symbol`.
- Проектная память serena (`write_memory` / `read_memory` / `list_memories`) — опциональна; конвенции проекта — в каталоге конвенций (`agents/` в core, `agents/site-core/` в хосте; этот файл — `workflow.md`), а не в памяти serena.
- Перед вызовами — прочитать схему инструмента в MCP-каталоге IDE; правила конвенции (порядок функций/констант/типов, экспорт, именование) serena-правкам не отменяют.

## CodeGraph (MCP)

CodeGraph — MCP-сервер структурной навигации по коду (граф зависимостей и символов проекта) через `codegraph_explore`. Конфигурация — user-level MCP IDE (вне репозитория); в `site-core` и хостах codegraph не настраивается кодом.

- Индекс — каталог `.codegraph/` в корне репозитория (БД и лог демона); локальный для машины, не коммитится: собственный `.codegraph/.gitignore` (`*` + `!.gitignore`) — отдельная строка в `.gitignore` хоста не нужна.
- Навигация — `codegraph_explore` для структуры проекта и связей между модулями; точечные LSP-символы и правки по символам — serena (раздел выше); инструменты взаимозаменяемы, выбор по задаче.
- Перед вызовами — прочитать схему инструмента в MCP-каталоге IDE.

## .gitignore

- Строки — **по алфавиту** (лексикографически по паттерну).
- **Исключение — порядок с `!`:** negation (`!…`) сразу **под** правилом, которое она снимает; без промежуточных строк.
- **Исключение — зависимые группы:** если порядок важен не для `!`, сначала более широкое правило, затем уточнения (как `public/**/*.html` и `public/*.xml` — обе строки в алфавитном блоке `public/`).
- **Import нет** — Git не подключает внешний `.gitignore`. Общий блок — эталон [`config/gitignore.host.example`](config/gitignore.host.example); хост держит свой `.gitignore` (синхронизация вручную) + **host-only** строки в конце, тоже по алфавиту.
- **Junction/postinstall** ([`linkDevConfig`](tools/lib/link-dev-config.js)): `.editorconfig`, `.vscode/extensions.json` — symlink на `node_modules/site-core/`; `.vscode/settings.json` — **генерируется** из [`.vscode/settings.json`](.vscode/settings.json) с путями `biome.lsp.bin` под nested `node_modules/site-core`. **Не коммитить** (`.editorconfig`, `.vscode/*` в gitignore).
- `agents/site-core` — junction на shared-конвенции (из `node_modules/site-core/agents/`), в gitignore хоста; `AGENTS.md` хоста — коммитится: роутер на `agents/site-core/` + host-only правила в `agents/` хоста (и `.qoder/rules/`: `project.md`, `privacy.md`, `testing.md` и т.п.).

## EditorConfig

- Канон — [`.editorconfig`](.editorconfig) (`root = true`). Spec **не поддерживает** `include` / `extends`.
- Хост: symlink `.editorconfig` → `node_modules/site-core/.editorconfig` через postinstall; файл в gitignore.

## GitHub Actions

**GitHub Actions выполняются только на раннерах GitHub** (`runs-on: ubuntu-latest`), не на сервере хостинга. На VPS нет runner'а, workflow-файлов и npm CI — только статика (nginx) и каталоги релизов.

| Где                                  | Что происходит                                                                                                                        |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| **Раннер GitHub**                    | checkout, `npm ci`, lint, test, upload-artifact; deploy-job — download artifact, **scp** на хостинг, **ssh** с shell-скриптом; **GitHub Pages** — `upload-pages-artifact` → `deploy-pages` |
| **Сервер хостинга (VPS)**            | приём файлов по scp; по ssh — `mv …/new → releases/<ts>`, **`ln -sfn … current`**, cleanup старых релизов. Без Actions                |
| **Локальная машина (`postinstall`)** | junction/symlink dev-конфига (VS Code, EditorConfig) + генерация шрифтов + **git pre-commit hook** + [`restoreRolldownWasmLockfile`](tools/restore-rolldown-wasm-lockfile.js) в lockfile хоста — **не связано** с деплоем |

Symlink `current` на хостинге — обычный `ln -sfn` в shell по ssh, не junction из `site-core-postinstall`.

Обновление `uses:` — [`tools/upgrade-github-actions.js`](tools/upgrade-github-actions.js) (cwd репозитория; только `owner/repo@tag`, не `./` и не reusable `org/repo/.github/workflows/…`).

| Где запускать                     | Что обновляется                                                                                                    |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| **`npm run upgrade` в site-core** | `.github/workflows/` site-core (`ci.yml`, `host-ci.yml`, …) |
| **`npm run upgrade` в consumer**  | bump git pin `site-core` + `@X.Y.Z` в reusable `uses:`; registry deps; browserslist; rolldown wasm lockfile; локальные `uses: actions/*` |

- Официальные actions (`actions/*`) — major-тег последнего релиза (`@v6`, не `@v6.0.3`).
- Сторонние actions — полный тег релиза (`@v1.2.5`).
- JavaScript-actions должны быть на Node.js 24 (`actions/checkout` и `actions/setup-node` — `@v6+`); composite-actions (`appleboy/*` и т.п.) — последний релиз.
- После обновления в логе CI не должно быть «Node.js 20 actions are deprecated».
- Ручная правка workflow — только если action не на GitHub Releases или нужен pin ниже latest.
- **После шага 3:** reusable workflows — pin `@X.Y.Z` в caller; **`npm run upgrade` в consumer** поднимает pin и `uses: …/site-core/…@` по latest GitHub Release.
- Скрипты `tools/upgrade.js`, `tools/restore-rolldown-wasm-lockfile.js` и `tools/upgrade-github-actions.js` — по разделу «Порядок в модуле» в [`code-style.md`](code-style.md).
- **YAML anchors / merge keys** (`<<: *ref`) в workflow **не поддерживаются** GitHub Actions — общую логику выносим в **reusable workflows** (`workflow_call`).

### Reusable workflows (site-core)

Файлы в [`.github/workflows/`](.github/workflows/):

| Workflow | Назначение |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| [`deploy-github-pages.yml`](.github/workflows/deploy-github-pages.yml) | artifact → `configure-pages` → [опц. Jekyll] → `upload-pages-artifact` → `deploy-pages` |
| [`deploy-static-releases.yml`](.github/workflows/deploy-static-releases.yml) | на **раннере**: artifact → scp → ssh; на **хостинге**: каталог релиза + `current`; `npm ci` только при `package-lock.json` в релизе |
| [`host-ci.yml`](.github/workflows/host-ci.yml) | checkout → node → restore `@emnapi/*` в lockfile → `npm ci` → lint → test → upload-artifact |

Хост после публикации site-core вызывает через `uses: <org>/site-core/.github/workflows/….yml@X.Y.Z`. Шаблон caller — [`config/ci.host.example.yml`](config/ci.host.example.yml).

- **`[skip`** в commit message — `if` на job **ci** в caller (`ci.yml` consumer-проекта), не в reusable.
- **Deploy opt-out** — `[no-deploy]` и `[WIP]`; deploy-job: `if: !contains(…, '[no-deploy]') && !contains(…, '[WIP]')` (деплой **по умолчанию**). См. раздел ниже.
- Deploy-job **не** checkout'ит репозиторий: artifact из `host-ci` → `download-artifact` → scp (VPS) или `deploy-github-pages` (Pages).
- **GitHub Pages:** Settings → Pages → **Source: GitHub Actions** (не ветка `gh-pages`). Официальные actions: `configure-pages`, при необходимости `jekyll-build-pages`, `upload-pages-artifact`, `deploy-pages`; deploy-job — `permissions: pages: write`, `id-token: write`, `environment: github-pages`. Ветку `gh-pages` можно удалить после миграции.
- Secrets deploy — `DEPLOY_SERVER_*`; test env (DB, auth) — опциональные secrets в `host-ci`.
- До публикации site-core (локальный `file:`) consumer держит **self-contained** `.github/workflows/ci.yml`. Переключение — **шаг 3** миграции.

### Порядок шагов host-ci

1. **Checkout** — `actions/checkout`
2. **Set up Node.js** — `actions/setup-node`
3. **Install dependencies** — `pre-npm-ci-restore-lockfile` (git pin site-core) → `npm ci`
4. **Lint** — `npm run lint`
5. **Build & Test** — input `test_command` (по умолчанию `npm test`)
6. **Upload artifact** — `actions/upload-artifact` (paths — input `artifact_paths`)

Deploy-static-releases (раннер GitHub): download artifact → scp → ssh. На хостинге по ssh: `releases/<timestamp>/` + `ln -sfn … current` + cleanup — без Actions на VPS.

Deploy-github-pages (раннер GitHub): download artifact → `configure-pages` → [опц. `jekyll-build-pages`] → `upload-pages-artifact` → `deploy-pages` (environment `github-pages`).

### Релиз site-core

Релиз site-core **не использует** deploy-keywords — только **ручной bump** `version` в `package.json`.

| Шаг | Действие                                                                  |
| --- | ------------------------------------------------------------------------- |
| 1   | Поднять `"version"` в `package.json` (semver вручную)                   |
| 2   | Синхронизировать `"version"` в `package-lock.json` (см. ниже)           |
| 3   | Дописать секцию в [`CHANGELOG.md`](CHANGELOG.md) (см. ниже)            |
| 4   | Push в `main`                                                             |
| 5   | CI: lint + test → job `release` в [`ci.yml`](.github/workflows/ci.yml) |

Job `release`: tag `X.Y.Z` (= `version`) + GitHub Release. Tag **уже есть** — skip, CI зелёный. Auto-bump нет.

Хосты pin: `"site-core": "github:<org>/site-core#X.Y.Z"` (предпочитаемый; эквивалент `git+https://…#X.Y.Z`) и `@X.Y.Z` в reusable `uses:`.

#### CHANGELOG.md

- Файл в **корне site-core**; формат [Keep a Changelog](https://keepachangelog.com/ru/1.1.0/), версии — SemVer.
- **Перед bump `version`** — `git status` и `git diff` (staged + unstaged): новая секция описывает только изменения, которые войдут в релизный коммит; не переносить в CHANGELOG то, что уже в предыдущем релизе на `main`.
- При bump `version` — новая секция `## [X.Y.Z] - YYYY-MM-DD` **сразу под** вводным абзацем (сверху, новые версии выше старых).
- Категории: `Added`, `Changed`, `Fixed`, `Removed` — только непустые; пункты для **потребителей** (хосты, bin, breaking, заметное поведение CLI), без перечисления каждого внутреннего рефакторинга.
- **Пути к файлам site-core** — markdown-ссылка от корня репозитория: `[tools/foo.js](tools/foo.js)` (на GitHub ведёт в исходник). Импорт `#core/…` в тексте — ссылка на путь **без** префикса: `#core/common/lib/foo.js` → `[common/lib/foo.js](common/lib/foo.js)`. Файлы **вне** репозитория (шаблоны хоста вроде `app/…`, `src/types/view.d.ts`, `ci.yml` consumer-проекта) — inline-код без ссылки. Если пункт начинается с экспорта или bin без явного пути — дай ссылку на основной файл модуля (например `generateHostFonts` → `tools/generate-host-fonts.js`, `site-core-upgrade` → `tools/upgrade.js`).
- Запись в CHANGELOG — **в том же коммите/PR**, что и bump `version`; job `release` файл не генерирует.

#### package-lock.json

- Поле `"version"` в lockfile — метаданные корневого пакета (копия из `package.json`), на `npm ci` / резолв deps не влияет.
- При изменении `"version"` в `package.json` (**site-core** и **хосты**, если поле есть) — в том же коммите выровнять корневое `"version"` и `packages[""].version` в `package-lock.json` (то же значение). Достаточно `npm install` без смены зависимостей или правка двух полей вручную.
- Не трогать `"version"` у записей зависимостей в `packages` — только корень проекта.

### Commit keywords в CI consumer-проекта

Deploy-job идёт **после успешного CI по умолчанию**. Маркеры в **commit message** (подстроки):

| Маркер | CI (lint/test) | Deploy |
| ------ | -------------- | ------ |
| *(нет)* | ✅ | ✅ |
| **`[no-deploy]`** | ✅ | ❌ |
| **`[WIP]`** | ✅ | ❌ |
| **`[skip`** (`[skip ci]`, `[skip lint]` …) | ❌ | ❌ |

```yaml
jobs:
  ci:
    if: ${{ !contains(github.event.head_commit.message, '[skip') }}
  deploy:
    needs: ci
    if: ${{ !contains(github.event.head_commit.message, '[no-deploy]') && !contains(github.event.head_commit.message, '[WIP]') }}
```

| Репозиторий | Деплой |
| ----------- | ------ |
| **site-core** | **не деплоится** — релиз по bump `version`, см. «Релиз site-core» |
| **consumer** | по умолчанию после CI — [`deploy-static-releases.yml`](.github/workflows/deploy-static-releases.yml) (VPS) или [`deploy-github-pages.yml`](.github/workflows/deploy-github-pages.yml) / self-contained steps в `ci.yml` |

- Встроенные `[skip ci]` / `[ci skip]` GitHub **отменяют весь workflow** на push — наш `[skip` на job `ci` даёт тот же эффект для caller с `needs: ci`.
- `[no-deploy]` и `[WIP]` — **кастомные** opt-out **только deploy**; CI всё равно выполняется. `[WIP]` — черновик в `main`: проверить, не выкатывать.
- README consumer-проекта — краткая таблица или ссылка на этот раздел + `ci.yml`.

`setup-node` — только после checkout: без репозитория нет `package-lock.json` для cache и корректного контекста job.

## Прод хоста (nginx)

Конфиг сервера (`tools/prod/*.conf`) — в git **хоста**: core не знает ни имён доменов, ни путей VPS и не генерирует его (см. «site-core и consumer-проекты»). Переносится вручную из эталона [`config/nginx.host.example.conf`](../config/nginx.host.example.conf). Пути указывают на `.../current/` — symlink, который [`deploy-static-releases.yml`](.github/workflows/deploy-static-releases.yml) перекидывает на каталог нового релиза.

- **`/sw.js` — без кеша.** Core пишет `sw.js` на статической сборке; обновление service worker браузер проверяет запросом по URL скрипта, поэтому `max-age` (в том числе из общего `location ~* \.(…|js|…)$`) откладывает вступление нового релиза на весь срок кеша. Нужен точный `location = /sw.js` с `expires -1;` — даёт `Cache-Control: no-cache` и сохраняет `ETag`, так что неизменившийся скрипт отвечает 304.
- **`add_header` внутрь location не наследуется:** достаточно одного `add_header` в location, и заголовки уровня `server` (CSP, `X-Content-Type-Options`, `Referrer-Policy`, …) на таких ответах исчезают. Кеш-политику в location задавай через `expires`; `add_header` оставляй там, где headers уровня server осознанно не нужны, — и тогда повторяй нужные явно.
- **Служебные страницы** — `location ^~ /__ { internal; }` с `root` на `…/current/app` (не `public`) и `error_page 404 /__/404/index.html; error_page 500 502 503 504 /__/update/index.html;`.
- **Бандлы** (`/bundles/*`) перекачиваются сами: версия в query (`?v=N&core=X.Y.Z`) меняется при bump `version.CSS`/`version.JS`, поэтому долгий `expires` им безвреден. Для HTML тот же `expires` означает, что правка SSR-разметки доходит до вернувшихся посетителей с задержкой; stale-while-revalidate в `sw.js` сглаживает это только там, где worker уже установлен.

**Деплой nginx не перезапускает** — он лишь кладёт релиз и переключает `current`; правку конфига применять вручную: `nginx -t && nginx -s reload`.

**Хост:** после подключения core-ассета, которому нужен свежий ответ (`sw.js`), проверять `curl -I https://<host>/sw.js` — в ответе не должно быть `max-age`.

## postinstall и GitHub Actions

**`site-core-postinstall` не трогает `.github/`** — это разные механизмы:

|                                | postinstall (`linkDevConfig`)                                                                               | GitHub Actions                                                                                                             |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **Где**                        | локальная машина разработчика                                                                               | раннеры GitHub + git-репозиторий                                                                                           |
| **Зачем**                      | junction Cursor/VSCode + генерация шрифтов + **pre-commit hook**                                            | CI, test, deploy (scp/ssh)                                                                                                 |
| **Почему не symlink workflow** | GitHub при `uses:` читает YAML из **git ref** опубликованного repo, не из `node_modules/site-core` на диске |
| **Как обновлять**              | `npm run postinstall` после смены шрифтов или `file:../site-core`                                           | workflow в git хоста (шаг 3 — thin caller) + `npm run upgrade` для `uses: actions/*`; reusable — в site-core, pin `@X.Y.Z` |

До шага 3 миграции хост **коммитит** self-contained `.github/workflows/ci.yml`. После — caller с `uses: <org>/site-core/.github/workflows/host-ci.yml@X.Y.Z`; junction на `node_modules` CI не заменит.

**`restoreRolldownWasmLockfile` и `npm ci`:** postinstall/`npm run upgrade` дописывают top-level `@emnapi/*` в lockfile хоста (npm на Windows их вырезает). `npm ci` на Linux выполняется **до** postinstall — без этих записей в закоммиченном `package-lock.json` CI падает. После `npm run upgrade` или `postinstall` **закоммитьте** `package-lock.json`. В [`host-ci.yml`](.github/workflows/host-ci.yml) перед `npm ci` — [`pre-npm-ci-restore-lockfile.js`](tools/pre-npm-ci-restore-lockfile.js) (страховка, pin site-core на GitHub).

## site-core и consumer-проекты

site-core **не знает** конкретных репозиториев-сайтов: без имён доменов, без статуса миграции, без «эталонов» в доке core. В core — только reusable workflows, шаблоны [`config/*.example.*`](config/) и shared-код. Конфигурация, CI caller и README — в git **consumer-проекта**.

## Миграция consumer-проекта на site-core

При переносе consumer-проекта на shared-пакет — по шагам (можно частями, `npm run lint:fix` после каждого):

| Шаг                  | Что сделать                                                                                                                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Зависимость          | `"site-core": "file:../site-core"`, `#core/*` imports, `site-core-lint` / `site-core-run` / `site-core-dev`                                                                                             |
| Biome                | `biome.json` → `"extends": ["./node_modules/site-core/config/biome.core.json"]`                                                                                                                         |
| Экспорты             | Все модули — `export { … }` в конце, имена по алфавиту; см. [`code-style.md`](code-style.md) («Порядок в модуле»)                                                                                                |
| site-config          | `configure-site.js` + `setSiteConfig({ port, routes })` в `app/server/lib/app.js`; client — `src/client/entries/main.js`                                                                                |
| app factory          | Тонкий `app.js` через `#core/server/lib/http-server.js` и `route-dispatcher.js`                                                                                                                         |
| dev                  | `"dev": "site-core-dev"`, `"preview": "site-core-dev --preview"`; `DEV_PORT` / `PORT` в `.env` или CI; Node стартует `tools/dev-server.js` (site-core), `createApp` — динамический import `app/server/lib/app.js` (`SITE_CORE_APP`); `app/server/main.js` / `src/server/main.js` не нужны |
| package.json (legacy) | Удалить `"main"`, `"name"` (не в [`package.host.example.json`](config/package.host.example.json)); удалить `app/server/main.js` — обёртка для `node .`, site-core её не использует                         |
| postinstall          | `"postinstall": "site-core-postinstall"` — symlink dev-конфига + шрифты + **pre-commit hook**; `.gitignore` — по [`config/gitignore.host.example`](config/gitignore.host.example), включая `tmp/` (`*tmp*`, `tmp`)                    |
| Агентские конвенции  | `AGENTS.md` хоста — тонкий роутер на `agents/site-core/` (junction ставит postinstall, в gitignore хоста) + host-only правила в `agents/` хоста; shared-конвенции не дублируются                                |
| pre-commit           | `"pre-commit": ["lint:fix", "test"]` в `package.json` — эталон [`config/package.host.example.json`](config/package.host.example.json); `@fastify/pre-commit` в devDependencies хоста **не нужен** |
| CI (шаг 3)           | Reusable `host-ci.yml` — [`config/ci.host.example.yml`](config/ci.host.example.yml); pin `"site-core": "github:<org>/site-core#X.Y.Z"`                                           |
| Прод (nginx)         | `tools/prod/main.conf` хоста — по [`config/nginx.host.example.conf`](config/nginx.host.example.conf); деплой nginx не перезапускает, применять вручную (`nginx -t && nginx -s reload`)                                                                 |
| Релиз site-core      | bump `version` в `package.json` + push в `main` — job `release` в [`ci.yml`](.github/workflows/ci.yml); см. раздел «Релиз site-core»                                                                        |
| Документация (шаг 3) | В README consumer-проекта — одна ссылка на [README site-core](README.md) (GitHub URL после публикации); без дубля CLI/imports/postinstall                                                                       |
