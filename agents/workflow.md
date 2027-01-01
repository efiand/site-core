# Workflow и документация

## Git и документация

- **Не выполняй `git add`, `git commit`, `git push`** без явной просьбы пользователя.
- Пользователь сам индексирует и коммитит изменения (в т.ч. через UI).
- `git status`, `git diff`, `git log` — только для диагностики, без изменения индекса и без коммитов.
- Коммиты и PR — только по явной просьбе пользователя.
- Не создавай markdown-файлы и прочую документацию, если пользователь не просил.

## tmp/ (временные файлы)

Одноразовые скрипты, черновики и промежуточные артефакты — **только** в `tmp/` **корня того репозитория**, где идёт работа (site-core или хост), не в `tools/` и не с префиксом `_` в tracked-путях.

- `tmp/` — в `.gitignore` каждого репозитория: в site-core — `tmp/*` + `!tmp/README.md`; в git — только [`tmp/README.md`](../tmp/README.md) (описание каталога). **Хост:** тот же подход — в `.gitignore` хоста строки `*tmp*` и `tmp` из эталона [`config/gitignore.host.example`](../config/gitignore.host.example); `tmp/README.md` хоста коммитится.
- **Biome** — `!tmp` в `files.includes` [`config/biome.core.json`](../config/biome.core.json) (хост наследует через `extends`).
- **TypeScript** — `tmp` в `exclude` [`config/tsconfig.base.json`](../config/tsconfig.base.json) и [`config/tsconfig.host.json`](../config/tsconfig.host.json).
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

- Индекс — каталог `.codegraph/` в корне репозитория (БД, лог демона, сокеты); он локальный для машины и не коммитится, а собственный `.codegraph/.gitignore` (`*` + `!.gitignore`) **коммитится** — это дефолт инструмента и тот же приём, что `.serena/.gitignore`: правило игнора едет в репозитории вместе с инструментом. Поэтому отдельной строки в `.gitignore` хоста не заводят: `git status` после `codegraph init` даёт `?? .codegraph/.gitignore`, и этот файл идёт в индекс (обычным `git add .`), а не прячется.
- Навигация — `codegraph_explore` для структуры проекта и связей между модулями; точечные LSP-символы и правки по символам — serena (раздел выше); инструменты взаимозаменяемы, выбор по задаче.
- Перед вызовами — прочитать схему инструмента в MCP-каталоге IDE.

## .gitignore

- Строки — **по алфавиту** (лексикографически по паттерну).
- **Исключение — порядок с `!`:** negation (`!…`) сразу **под** правилом, которое она снимает; без промежуточных строк.
- **Исключение — зависимые группы:** если порядок важен не для `!`, сначала более широкое правило, затем уточнения (как `public/**/*.html` и `public/*.xml` — обе строки в алфавитном блоке `public/`).
- **Import нет** — Git не подключает внешний `.gitignore`. Общий блок — эталон [`config/gitignore.host.example`](../config/gitignore.host.example); хост держит свой `.gitignore` (синхронизация вручную) + **host-only** строки в конце, тоже по алфавиту.
- **Junction/postinstall** ([`linkDevConfig`](../tools/lib/link-dev-config.js)): `.editorconfig`, `.vscode/extensions.json` — symlink на `node_modules/site-core/`; `.vscode/settings.json` — **генерируется** из [`.vscode/settings.json`](../.vscode/settings.json) с путями `biome.lsp.bin`, `markdownlint.configFile` и `yaml.schemas` под nested `node_modules/site-core`. **Не коммитить** (`.editorconfig`, `.vscode/*` в gitignore).
- `agents/site-core` — junction на shared-конвенции (из `node_modules/site-core/agents/`), в gitignore хоста; `AGENTS.md` хоста — коммитится: роутер на `agents/site-core/` + host-only правила в `agents/` хоста (и `.qoder/rules/`: `project.md`, `privacy.md`, `testing.md` и т.п.).
- **Игноры инструментов** — `.serena/.gitignore` и `.codegraph/.gitignore` **коммитятся**: файл пишет сам инструмент, и его содержимое — часть контракта каталога (у CodeGraph это `*` + `!.gitignore`). Хостовой строкой `.serena` / `.codegraph` его не перекрывают: Git не позволяет включить содержимое исключённого каталога, и описание назначения каталога из репозитория просто исчезает. Исключение — каталог, который хост не хочет видеть вовсе: тогда строка хоста первична, а вложенный файл не попадает в индекс.

## Gitattributes

- Канон — [`.gitattributes`](../.gitattributes): `* text=auto eol=lf` (LF и в индексе, и в checkout), `binary` для изображений/шрифтов/архивов, `eol=crlf` для `*.bat`/`*.cmd`.
- Отличает от `.editorconfig`: тот задаёт окончания **в редакторе**, атрибут — **в репозитории**; локальный `core.autocrlf` остаётся `false`, чтобы правило не зависело от конфига машины.
- Хост: **коммитит свою копию**, symlink не подходит — Git читает атрибуты при checkout и `add`, то есть до `npm install`, когда `node_modules/site-core` ещё нет. Эталон — корневой `.gitattributes` `site-core` (он же приезжает в `node_modules/site-core/.gitattributes`), копируется без правок.
- В репозитории, где CRLF уже лежит в индексе, после добавления файла — разовый `git add --renormalize .`; правка только окончаний строк, содержимое не меняется.

## EditorConfig

- Канон — [`.editorconfig`](../.editorconfig) (`root = true`). Spec **не поддерживает** `include` / `extends`.
- Хост: symlink `.editorconfig` → `node_modules/site-core/.editorconfig` через postinstall; файл в gitignore.

## Markdownlint

- Пресет — [`config/markdownlint.core.jsonc`](../config/markdownlint.core.jsonc); правила и поправки под местные конвенции — [`code-style.md`](code-style.md) («Markdown»). Вход в `lint` / `lint:fix` — [`tools/lint-markdown.js`](../tools/lint-markdown.js) (CLI) и [`tools/lib/lint-markdown.js`](../tools/lib/lint-markdown.js) (логика).
- **Доставка до хостов — без symlink.** `site-core-lint` ([`tools/lint.js`](../tools/lint.js)) работает из зависимости `site-core`, а либа передаёт пресет абсолютным `--config`, поэтому хосту не нужен ни конфиг в корне, ни ссылка на него: набор правил приезжает вместе с пином. Symlink занял бы имя `.markdownlint-cli2.jsonc`, которым хост настраивается точечно, и перезаписывался бы `postinstall`.
- Точечная настройка хоста — собственный `.markdownlint-cli2.jsonc` в корне: инструмент находит его сам и перекрывает правила по одному. В отличие от junction'ов из `node_modules`, такой файл **коммитится**.
- Игнорирование — `gitignore: true`: список берётся из `.gitignore` проверяемого дерева, `tmp/`, `dist/`, `node_modules/` и `agents/site-core` в пресете не перечисляются.
- `ignores` пресета — служебные каталоги инструментов (`.serena/**`: памяти перегенерируются, их разметка не предмет конвенции). `markdownlint-cli2` объединяет `config` по одному правилу, а `ignores` файлом хоста **заменяет целиком**, поэтому [`buildMarkdownArgv`](../tools/lib/lint-markdown.js) перечитывает список из пресета и добавляет его отрицаниями (`#.serena/**`) к аргументам — на командной строке их нечем переопределить.
- Один раз после обновления пина — `npm run lint:fix` в хосте: `--fix` чинит стиль маркеров, пустые строки вокруг заголовков/списков и финальный перевод строки; остальное — правкой вручную.

## GitHub Actions

**GitHub Actions выполняются только на раннерах GitHub** (`runs-on: ubuntu-latest`), не на сервере хостинга. На VPS нет runner'а, workflow-файлов и npm CI — только статика (nginx) и каталоги релизов.

| Где                                  | Что происходит                                                                                                                                                                             |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Раннер GitHub**                    | checkout, `npm ci`, lint, test, upload-artifact; deploy-job — download artifact, **scp** на хостинг, **ssh** с shell-скриптом; **GitHub Pages** — `upload-pages-artifact` → `deploy-pages` |
| **Сервер хостинга (VPS)**            | приём файлов по scp; по ssh — `mv …/new → releases/<ts>`, **`ln -sfn … current`**, cleanup старых релизов. Без Actions                                                                     |
| **Локальная машина (`postinstall`)** | junction/symlink dev-конфига (VS Code, EditorConfig) + генерация шрифтов + **git pre-commit hook** — **не связано** с деплоем                                                              |

Symlink `current` на хостинге — обычный `ln -sfn` в shell по ssh, не junction из `site-core-postinstall`.

Обновление `uses:` — [`tools/lib/upgrade-github-actions.js`](../tools/lib/upgrade-github-actions.js) (cwd репозитория; только `owner/repo@tag`, не `./` и не reusable `org/repo/.github/workflows/…`).

| Где запускать                     | Что обновляется                                                                                                                                      |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`npm run upgrade` в site-core** | `.github/workflows/` site-core (`ci.yml`, `host-ci.yml`, …)                                                                                          |
| **`npm run upgrade` в consumer**  | bump git pin `site-core` + `@X.Y.Z` в reusable `uses:`; registry deps; browserslist; проверка wasm-поддерева в lockfile; локальные `uses: actions/*` |

- Официальные actions (`actions/*`) — major-тег последнего релиза (`@v6`, не `@v6.0.3`).
- Сторонние actions — полный тег релиза (`@v1.2.5`).
- JavaScript-actions должны быть на Node.js 24 (`actions/checkout` и `actions/setup-node` — `@v6+`); composite-actions (`appleboy/*` и т.п.) — последний релиз.
- **Версия Node.js — в `.nvmrc`:** и в core ([`ci.yml`](../.github/workflows/ci.yml)), и в хосте ([`host-ci.yml`](../.github/workflows/host-ci.yml)) `actions/setup-node` читает её через `node-version-file: .nvmrc`; `node-version` в workflow не дублируется. `setup-node` в reusable workflow берёт файл из **вызывающего** репозитория, поэтому `.nvmrc` коммитит хост — до bump-а пина, иначе шаг упадёт на отсутствующем файле.
- После обновления в логе CI не должно быть «Node.js 20 actions are deprecated».
- Ручная правка workflow — только если action не на GitHub Releases или нужен pin ниже latest.
- **После шага 3:** reusable workflows — pin `@X.Y.Z` в caller; **`npm run upgrade` в consumer** поднимает pin и `uses: …/site-core/…@` по latest GitHub Release.
- Скрипты `tools/upgrade.js`, `tools/check-rolldown-wasm-lockfile.js` и `tools/lib/upgrade-github-actions.js` — по разделу «Порядок в модуле» в [`code-style.md`](code-style.md).
- **Менеджер пакетов — только npm** (`package-lock.json`, `npm ci` во всех workflow). Чужой lock в корне (`pnpm-lock.yaml`, `yarn.lock`, `bun.lock`, `bun.lockb`) уводит шаг browserslist в другой менеджер: `update-browserslist-db` выбирает его по факту наличия файла и проверяет pnpm/bun раньше npm, флага «принудить npm» нет. Предупреждение — `findForeignLockfiles` в [`tools/lib/upgrade.js`](../tools/lib/upgrade.js); pnpm 12 на таком шаге падает с `ERR_PNPM_IGNORED_BUILDS` и обрывает `npm run upgrade`, успевая перевести `node_modules` на симлинки в `.pnpm`.
- **YAML anchors / merge keys** (`<<: *ref`) в workflow **не поддерживаются** GitHub Actions — общую логику выносим в **reusable workflows** (`workflow_call`).

### Reusable workflows (site-core)

Файлы в [`.github/workflows/`](../.github/workflows/):

| Workflow                                                                        | Назначение                                                                                                                          |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| [`deploy-github-pages.yml`](../.github/workflows/deploy-github-pages.yml)       | artifact → `configure-pages` → [опц. Jekyll] → `upload-pages-artifact` → `deploy-pages`                                             |
| [`deploy-static-releases.yml`](../.github/workflows/deploy-static-releases.yml) | на **раннере**: artifact → scp → ssh; на **хостинге**: каталог релиза + `current`; `npm ci` только при `package-lock.json` в релизе |
| [`host-ci.yml`](../.github/workflows/host-ci.yml)                               | checkout → node → `npm ci` → lint → test → upload-artifact                                                                          |

Хост после публикации site-core вызывает через `uses: <org>/site-core/.github/workflows/….yml@X.Y.Z`. Шаблон caller — [`config/ci.host.example.yml`](../config/ci.host.example.yml).

- **`[skip`** в commit message — `if` на job **ci** в caller (`ci.yml` consumer-проекта), не в reusable.
- **Deploy opt-out** — `[no-deploy]` и `[WIP]`; deploy-job: `if: !contains(…, '[no-deploy]') && !contains(…, '[WIP]')` (деплой **по умолчанию**). См. раздел ниже.
- Deploy-job **не** checkout'ит репозиторий: artifact из `host-ci` → `download-artifact` → scp (VPS) или `deploy-github-pages` (Pages).
- **GitHub Pages:** Settings → Pages → **Source: GitHub Actions** (не ветка `gh-pages`). Официальные actions: `configure-pages`, при необходимости `jekyll-build-pages`, `upload-pages-artifact`, `deploy-pages`; deploy-job — `permissions: pages: write`, `id-token: write`, `environment: github-pages`. Ветку `gh-pages` можно удалить после миграции.
- Secrets deploy — `DEPLOY_SERVER_*`; test env (DB, auth) — опциональные secrets в `host-ci`.
- До публикации site-core (локальный `file:`) consumer держит **self-contained** `.github/workflows/ci.yml`. Переключение — **шаг 3** миграции.

### Порядок шагов host-ci

1. **Checkout** — `actions/checkout`
2. **Set up Node.js** — `actions/setup-node` с `node-version-file: .nvmrc` (файл в корне хоста)
3. **Install dependencies** — `npm ci`
4. **Lint** — `npm run lint`
5. **Build & Test** — input `test_command` (по умолчанию `npm test`)
6. **Upload artifact** — `actions/upload-artifact` (paths — input `artifact_paths`)

Deploy-static-releases (раннер GitHub): download artifact → scp → ssh. На хостинге по ssh: `releases/<timestamp>/` + `ln -sfn … current` + cleanup — без Actions на VPS.

Deploy-github-pages (раннер GitHub): download artifact → `configure-pages` → [опц. `jekyll-build-pages`] → `upload-pages-artifact` → `deploy-pages` (environment `github-pages`).

### Релиз site-core

Релиз site-core **не использует** deploy-keywords — только **ручной bump** `version` в `package.json`.

| Шаг | Действие                                                                  |
| --- | ------------------------------------------------------------------------- |
| 1   | Поднять `"version"` в `package.json` (semver вручную)                     |
| 2   | Синхронизировать `"version"` в `package-lock.json` (см. ниже)             |
| 3   | Дописать секцию в [`CHANGELOG.md`](../CHANGELOG.md) (см. ниже)            |
| 4   | Переставить пин эталона на ту же отметку (см. ниже)                       |
| 5   | Push в `main`                                                             |
| 6   | CI: lint + test → job `release` в [`ci.yml`](../.github/workflows/ci.yml) |

Job `release`: tag `X.Y.Z` (= `version`) + GitHub Release. Tag **уже есть** — skip, CI зелёный. Auto-bump нет.

Релиз двигает `"version"` в [`package.json`](../package.json) и пин эталона [`config/package.host.example.json`](../config/package.host.example.json) одним коммитом: отметка примера равна версии ядра, и равенство проверяет [`tools/check-example-pin.js`](../tools/check-example-pin.js) в `lint-static-check` (гейт судит только дерево пакета `site-core`: `site-core-lint` прогоняет тот же список в каталоге издания и там молчит по имени пакета — даже если пример скопирован в дерево издания). Пин на последнюю вышедшую отметку так не проверяется: её свежесть знает только `git ls-remote --tags origin` (сеть), а локальные теги отстают от origin и ничего не доказывают. До шага CI, создающего тег, пример указывает на ещё отсутствующий тег — окно равно длительности CI; у отстающего пина окна нет, но есть молчаливая установка на прошлую ревизию.

Хосты pin: `"site-core": "github:<org>/site-core#X.Y.Z"` (предпочитаемый; эквивалент `git+https://…#X.Y.Z`) и `@X.Y.Z` в reusable `uses:`.

#### CHANGELOG.md

- Файл в **корне site-core**; формат [Keep a Changelog](https://keepachangelog.com/ru/1.1.0/), версии — SemVer.
- **Перед bump `version`** — `git status` и `git diff` (staged + unstaged): новая секция описывает только изменения, которые войдут в релизный коммит; не переносить в CHANGELOG то, что уже в предыдущем релизе на `main`.
- **Признак готовящегося релиза — git самого site-core**, не хоста и не локальных тегов: по `git show origin/main:CHANGELOG.md`. Если заголовок `## [X.Y.Z]` там уже есть — секция **вышла** (запись члога идёт в том же коммите, что и bump `version`), дописывать в неё нельзя. `git tag -l` и `git describe` локально отстают от origin (теги не подтянуты) и ничего не доказывают; состояние хоста — тем более: пока правки хоста не закончены, core может уйти вперёд на несколько релизов.
- **Правка идёт в секцию готовящегося релиза; новую секцию не создавать.** Признак: `"version"` в рабочем дереве больше, чем в `git show origin/main:package.json` (bump уже в дифе), либо секция этой версии появляется в `git diff origin/main -- CHANGELOG.md`. Тогда пункт **дописывается в существующую секцию** этой версии в подходящую категорию (`Added` → `Changed` → `Fixed` → `Removed`), заголовок и дата не меняются. `## [Unreleased]` не заводим — в истории site-core таких секций нет.
- **Готовящегося релиза нет (`"version"` равна версии на `origin/main`) — в CHANGELOG не пиши и версию не поднимай: спроси у пользователя, в какой релиз идёт запись.** Молча дописать пункт в вышедшую секцию — типовая ошибка агента. Проверка — [`tools/check-changelog-release.js`](../tools/check-changelog-release.js): входит в `lint-static-check`, значит её гоняют и `npm run lint`, и pre-commit, и CI. Гейт различает правку и добавление: исправить текст **существующего** пункта вышедшей секции (опечатка, битая ссылка, уточнение формулировки) можно и в общем коммите, а новая строка в вышедшую секцию не добавляется никогда.
- **Секция есть и у релиза без правок кода.** Дока и тесты изменяют ядро так же, как код: `agents/*.md` доезжают до издания ссылкой `agents/site-core` → `node_modules/site-core/agents` ([`tools/lib/link-dev-config.js`](../tools/lib/link-dev-config.js) на postinstall), и контракт в них читает агент издания, — поэтому новое правило доки стоит в CHANGELOG на тех же правах, что новый параметр функции. Пункт «Хост:» в такой секции прямо пишет, что правок в коде нет и `version.CSS` / `version.JS` издания не двигаются: перепин меняет `&core=` в URL ассетов сам.
- При bump `version` — новая секция `## [X.Y.Z] - YYYY-MM-DD` **сразу под** вводным абзацем (сверху, новые версии выше старых).
- Категории: `Added`, `Changed`, `Fixed`, `Removed` — только непустые; пункты для **потребителей** (хосты, bin, breaking, заметное поведение CLI), без перечисления каждого внутреннего рефакторинга.
- **Имен и состояний изданий-потребителей в записи нет** — действует инвариант раздела «site-core и consumer-проекты» ниже: ни имени репозитория, ни домена, ни статуса миграции, ни переписи пинов («четыре дерева на `1.19.1`, одно на `1.19.0`»), ни «перепин выполнен, правка доступна в изданиях». Пункт «Хост:» — контракт агента издания: что изменится с перепина и что сделать, а не отчёт о том, до чего автор правки успел её применить. Замер остаётся числом и распределением находок по деревьям («в четырёх `0 → 0`, в пятом `3 → 0`», «в двух дельта единичная: `CSS 12 → 13` и `CSS 4 → 5`»), а местом правки — путь относительно корня хоста (`src/client/css/blocks/form-group.css` издания): это объём проверки ядра, а не перепись хостов. Машинной проверки нет по той же причине: список запрещённых имён и формулировок сам был бы знанием о хостах.
- **Прилагательного от «ядро» в записи нет** — принадлежность называется существительным (`лексики ядра`, `ограничения ядра`) или именем пакета (`лексика site-core`); см. § «Терминология» [`communication.md`](communication.md).
- **Пути к файлам site-core** — markdown-ссылка от корня репозитория: `[tools/foo.js](tools/foo.js)` (на GitHub ведёт в исходник). Импорт `#core/…` в тексте — ссылка на путь **без** префикса: `#core/common/lib/foo.js` → `[common/lib/foo.js](common/lib/foo.js)`. Файлы **вне** репозитория (шаблоны хоста вроде `app/…`, `src/types/view.d.ts`, `ci.yml` consumer-проекта) — inline-код без ссылки. Если пункт начинается с экспорта или bin без явного пути — дай ссылку на основной файл модуля (например `generateHostFonts` → `tools/lib/generate-host-fonts.js`, `site-core-upgrade` → `tools/upgrade.js`). **Документ из подкаталога** (`agents/`, `docs/`) пишет цель от своего каталога — `../tools/foo.js`: GitHub и редактор резолвят относительную ссылку от папки файла, а не от корня.
- Запись в CHANGELOG — **в том же коммите/PR**, что и bump `version`; job `release` файл не генерирует.

#### package-lock.json

- Поле `"version"` в lockfile — метаданные корневого пакета (копия из `package.json`), на `npm ci` / резолв deps не влияет.
- При изменении `"version"` в `package.json` (**site-core** и **хосты**, если поле есть) — в том же коммите выровнять корневое `"version"` и `packages[""].version` в `package-lock.json` (то же значение). Достаточно `npm install` без смены зависимостей или правка двух полей вручную.
- Не трогать `"version"` у записей зависимостей в `packages` — только корень проекта.

### Commit keywords в CI consumer-проекта

Deploy-job идёт **после успешного CI по умолчанию**. Маркеры в **commit message** (подстроки):

| Маркер                                     | CI (lint/test) | Deploy |
| ------------------------------------------ | -------------- | ------ |
| _(нет)_                                    | ✅             | ✅     |
| **`[no-deploy]`**                          | ✅             | ❌     |
| **`[WIP]`**                                | ✅             | ❌     |
| **`[skip`** (`[skip ci]`, `[skip lint]` …) | ❌             | ❌     |

```yaml
jobs:
  ci:
    if: ${{ !contains(github.event.head_commit.message, '[skip') }}
  deploy:
    needs: ci
    if: ${{ !contains(github.event.head_commit.message, '[no-deploy]') && !contains(github.event.head_commit.message, '[WIP]') }}
```

| Репозиторий   | Деплой                                                                                                                                                                                                                        |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **site-core** | **не деплоится** — релиз по bump `version`, см. «Релиз site-core»                                                                                                                                                             |
| **consumer**  | по умолчанию после CI — [`deploy-static-releases.yml`](../.github/workflows/deploy-static-releases.yml) (VPS) или [`deploy-github-pages.yml`](../.github/workflows/deploy-github-pages.yml) / self-contained steps в `ci.yml` |

- Встроенные `[skip ci]` / `[ci skip]` GitHub **отменяют весь workflow** на push — наш `[skip` на job `ci` даёт тот же эффект для caller с `needs: ci`.
- `[no-deploy]` и `[WIP]` — **кастомные** opt-out **только deploy**; CI всё равно выполняется. `[WIP]` — черновик в `main`: проверить, не выкатывать.
- README consumer-проекта — краткая таблица или ссылка на этот раздел + `ci.yml`.

`setup-node` — только после checkout: без репозитория нет `package-lock.json` для cache и корректного контекста job.

## Прод хоста (nginx)

Конфиг сервера (`tools/prod/*.conf`) — в git **хоста**: core не знает ни имён доменов, ни путей VPS и не генерирует его (см. «site-core и consumer-проекты»). Переносится вручную из эталона [`config/nginx.host.example.conf`](../config/nginx.host.example.conf). Пути указывают на `.../current/` — symlink, который [`deploy-static-releases.yml`](../.github/workflows/deploy-static-releases.yml) перекидывает на каталог нового релиза.

- **`/sw.js` — без кеша.** Core пишет `sw.js` на статической сборке; обновление service worker браузер проверяет запросом по URL скрипта, поэтому `max-age` (в том числе из общего `location ~* \.(…|js|…)$`) откладывает вступление нового релиза на весь срок кеша. Нужен точный `location = /sw.js` с `expires -1;` — даёт `Cache-Control: no-cache` и сохраняет `ETag`, так что неизменившийся скрипт отвечает 304.
- **Персональный HTML — `private, no-store`.** Динамический рендер админки и авторизованной страницы помечается в [`server/lib/route-dispatcher.js`](../server/lib/route-dispatcher.js). Паттерн директив, по которым [`/sw.js`](../common/lib/service-worker-script.js) такой ответ не хранит и не отдаёт из кеша, — в [`common/constants/cache-control.js`](../common/constants/cache-control.js). `proxy_pass` на Node настраивать не нужно: nginx передаёт заголовок бэкенда как есть (свой `add_header Cache-Control` в location не заменяет его, а добавляется вторым значением).
- **`add_header` внутрь location не наследуется:** достаточно одного `add_header` в location, и заголовки уровня `server` (CSP, `X-Content-Type-Options`, `Referrer-Policy`, …) на таких ответах исчезают. Кеш-политику в location задавай через `expires`; `add_header` оставляй там, где headers уровня server осознанно не нужны, — и тогда повторяй нужные явно.
- **Служебные страницы** — `location ^~ /__ { internal; }` с `root` на `…/current/app` (не `public`) и `error_page 404 /__/404/index.html; error_page 500 502 503 504 /__/update/index.html;`.
- **Бандлы** (`/bundles/*`) перекачиваются сами: версия в query (`?v=N&core=X.Y.Z`) меняется при bump `version.CSS`/`version.JS`, поэтому долгий `expires` им безвреден. Для HTML тот же `expires` означает, что правка SSR-разметки доходит до вернувшихся посетителей с задержкой; stale-while-revalidate в `sw.js` сглаживает это только там, где worker уже установлен.

**Деплой nginx не перезапускает** — он лишь кладёт релиз и переключает `current`; правку конфига применять вручную: `nginx -t && nginx -s reload`.

**Хост:** после подключения core-ассета, которому нужен свежий ответ (`sw.js`), проверять `curl -I https://<host>/sw.js` — в ответе не должно быть `max-age`. У динамического хоста — `curl -I https://<host>/admin` с `private, no-store` в ответе.

## postinstall и GitHub Actions

**`site-core-postinstall` не трогает `.github/`** — это разные механизмы:

|                                | postinstall (`linkDevConfig`)                                                 | GitHub Actions                                                                                                             |
| ------------------------------ | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **Где**                        | локальная машина разработчика                                                 | раннеры GitHub + git-репозиторий                                                                                           |
| **Зачем**                      | junction Cursor/VSCode + генерация шрифтов + **pre-commit hook**              | CI, test, deploy (scp/ssh)                                                                                                 |
| **Почему не symlink workflow** | linkDevConfig создаёт ссылки в рабочем дереве хоста, и все они в `.gitignore` | GitHub при `uses:` читает YAML из **git ref** опубликованного repo: диск хоста runner не видит                             |
| **Как обновлять**              | `npm run postinstall` после смены шрифтов или `file:../site-core`             | workflow в git хоста (шаг 3 — thin caller) + `npm run upgrade` для `uses: actions/*`; reusable — в site-core, pin `@X.Y.Z` |

До шага 3 миграции хост **коммитит** self-contained `.github/workflows/ci.yml`. После — caller с `uses: <org>/site-core/.github/workflows/host-ci.yml@X.Y.Z`; junction на `node_modules` CI не заменит.

**Wasm-поддерево rolldown в lockfile и `npm ci`:** npm на не-wasm ОС вырезает из lockfile optional wasm-поддерево rolldown. Ломающим является **частичный** вырез: запись `@rolldown/binding-wasm32-wasi` осталась, а заявленные в её `dependencies` подпакеты (`@emnapi/*`, `@napi-rs/wasm-runtime`, `@tybys/wasm-util` — набор зависит от версии rolldown) — нет → `npm ci` падает с `EUSAGE … Missing: @emnapi/core@… from lock file` **до** postinstall (проверено на npm 11.16: lock с обёрткой без emnapi-записей падает, lock вообще без обёртки — проходит). Отсутствие всей обёртки безопасно. На `rolldown` ≥ 1.5 обёртка зависит только от `@oxc-project/types`, поэтому lockfile никто не правит: самопроверка [`tools/check-rolldown-wasm-lockfile.js`](../tools/check-rolldown-wasm-lockfile.js) в `lint` / `lint:fix` и в конце `npm run upgrade` ничего не меняет, только указывает починить lockfile установкой. Закоммиченный `package-lock.json` после `npm run upgrade` или `postinstall` обязателен.

## site-core и consumer-проекты

site-core **не знает изданий** — это свойство дерева, а не стиль изложения. Граница проверяется по одному признаку: фразу выводит дерево ядра (код, [`config/`](../config/), git site-core) — или ей нужен каталог издания. Второе в ядре не пишется нигде: ни в коде и комментариях, ни в доке, ни в тестовой фикстуре, ни в записи [`CHANGELOG.md`](../CHANGELOG.md). Знание о своих изданиях живёт в конвенции уровня хоста (`agents/` хоста, `.qoder/rules/`), куда ядро не заглядывает.

- **Имя** — репозиторий издания, org, домен, путь на VPS, «эталонный сайт» и производные от них. Издание называется **издание**, место правки — путь относительно корня хоста (`app/server/lib/page.js`).
- **Состояние** — на каком пине стоит издание, перепинено ли оно, какие правки в нём уже сделаны, сколько деревьев держит ту или иную версию. Ядро не читает каталог издания и не знает, дожил ли пин до пользователя: такая строка правдива в момент замера и лжёт для каждого издания, которое ещё не перепинено. Под этим же запретом статус миграции.
- **Числа — про ядро, а не про издания.** Замер остаётся числом находок и их распределением по анонимным деревьям («в четырёх `0 → 0`, в пятом `3 → 0`»): это объём проверки, который читатель повторяет на своём дереве, а не перепись хостов. Следствие по ревизии допустимо и в другой форме — «деревья на пинах ниже `X.Y.Z` держат шаг в `scripts`, но не в раннере» выводится из git ядра (что вошло в какой тег), а не из каталога издания.
- **Пункт «Хост:» — контракт, а не отчёт**: пишет, что изменится с перепина и что изданию сделать («с перепина на `X.Y.Z` `site-core-lint` прогоняет …»), в безличной форме и без утверждений о выполненном.
- В core — только reusable workflows, шаблоны [`config/*.example.*`](../config/) и shared-код. Конфигурация, CI caller, прод-конфиг и README — в git **consumer-проекта**.
- **Машинной проверки нет** — по той же причине, что и у имён: список запрещённых формулировок был бы неполным и сам был бы знанием о хостах, собранным в дереве ядра, а гейты `check-*` читают то дерево, в котором живут.

## Миграция consumer-проекта на site-core

При переносе consumer-проекта на shared-пакет — по шагам (можно частями, `npm run lint:fix` после каждого):

| Шаг                   | Что сделать                                                                                                                                                                                                                                                                                   |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Зависимость           | `"site-core": "file:../site-core"`, `#core/*` imports, `site-core-lint` / `site-core-run` / `site-core-dev`                                                                                                                                                                                   |
| Biome                 | `biome.json` → `"extends": ["./node_modules/site-core/config/biome.core.json"]`                                                                                                                                                                                                               |
| Экспорты              | Все модули — `export { … }` в конце, имена по алфавиту; см. [`code-style.md`](code-style.md) («Порядок в модуле»)                                                                                                                                                                             |
| site-config           | `configure-site.js` + `setSiteConfig({ port, routes })` в `app/server/lib/app.js`; client — `src/client/entries/main.js`                                                                                                                                                                      |
| app factory           | Тонкий `app.js` через `#core/server/lib/http-server.js` и `route-dispatcher.js`                                                                                                                                                                                                               |
| dev                   | `"dev": "site-core-dev"`, `"preview": "site-core-dev --preview"`; `DEV_PORT` / `PORT` в `.env` или CI; Node стартует `tools/lib/dev-server.js` (site-core), `createApp` — динамический import `app/server/lib/app.js` (`SITE_CORE_APP`); `app/server/main.js` / `src/server/main.js` не нужны |
| package.json (legacy) | Удалить `"main"`, `"name"` (не в [`package.host.example.json`](../config/package.host.example.json)); удалить `app/server/main.js` — обёртка для `node .`, site-core её не использует                                                                                                         |
| postinstall           | `"postinstall": "site-core-postinstall"` — symlink dev-конфига + шрифты + **pre-commit hook**; `.gitignore` — по [`config/gitignore.host.example`](../config/gitignore.host.example), включая `tmp/` (`*tmp*`, `tmp`)                                                                         |
| Агентские конвенции   | `AGENTS.md` хоста — тонкий роутер на `agents/site-core/` (junction ставит postinstall, в gitignore хоста) + host-only правила в `agents/` хоста; shared-конвенции не дублируются                                                                                                              |
| pre-commit            | `"pre-commit": ["lint:fix", "test"]` в `package.json` — эталон [`config/package.host.example.json`](../config/package.host.example.json); `@fastify/pre-commit` в devDependencies хоста **не нужен**                                                                                          |
| CI (шаг 3)            | Reusable `host-ci.yml` — [`config/ci.host.example.yml`](../config/ci.host.example.yml); pin `"site-core": "github:<org>/site-core#X.Y.Z"`                                                                                                                                                     |
| Прод (nginx)          | `tools/prod/main.conf` хоста — по [`config/nginx.host.example.conf`](../config/nginx.host.example.conf); деплой nginx не перезапускает, применять вручную (`nginx -t && nginx -s reload`)                                                                                                     |
| Релиз site-core       | bump `version` в `package.json` + push в `main` — job `release` в [`ci.yml`](../.github/workflows/ci.yml); см. раздел «Релиз site-core»                                                                                                                                                       |
| Документация (шаг 3)  | В README consumer-проекта — одна ссылка на [README site-core](../README.md) (GitHub URL после публикации); без дубля CLI/imports/postinstall                                                                                                                                                  |
