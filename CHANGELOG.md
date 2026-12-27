# Changelog

Формат — [Keep a Changelog](https://keepachangelog.com/ru/1.1.0/), версии — [SemVer](https://semver.org/lang/ru/).

## [1.15.0] - 2026-12-27

### Added

- [tools/check-css-text-decoration.js](tools/check-css-text-decoration.js) (логика — [tools/lib/check-css-text-decoration.js](tools/lib/check-css-text-decoration.js)): самопроверка CSS — сокращённое `text-decoration` запрещено. Обход CSS-файлов вынесен из [tools/lib/check-css-hex.js](tools/lib/check-css-hex.js) в [tools/lib/collect-css-files.js](tools/lib/collect-css-files.js) (`collectCssFiles`; к пропускаемым каталогам добавлен `dist/`, чтобы проверка не читала собранные бандлы). Строки, начинающиеся с `/*` или `*`, пропускаются — пример в комментарии не нарушение. Проверка входит в `lint-static-check` ([package.json](package.json), [tools/lib/lint-static-check.js](tools/lib/lint-static-check.js)): её гоняют `npm run lint`, pre-commit и CI site-core, на хосте — `site-core-lint`. [test/tools/check-css-text-decoration.spec.js](test/tools/check-css-text-decoration.spec.js).

### Changed

- [client/css/blocks/cookie-consent.core.css](client/css/blocks/cookie-consent.core.css): `.cookie-consent__link` — `text-decoration-line: underline` вместо сокращённого `text-decoration: underline`. База [client/css/common/global.core.css](client/css/common/global.core.css) задаёт `a, button { text-decoration-thickness: from-font; text-decoration-skip-ink: none }` и не трогает линию (у `a` она из UA), но сокращённое свойство вместе с линией сбрасывает `thickness` в `auto`, а `color` в `currentColor` — то есть любое переопределение шортхандом убивает толщину из шрифта ниже по каскаду. Ровно это делали хостовые `a { text-decoration: none }` / `.button { text-decoration: none }` в позднем слое: подчёркивание ссылок снова рисовалось толщиной из UA. В [client/css/common/global.core.css](client/css/common/global.core.css) — комментарий-ограничение над базой `a, button`.
- [agents/code-style.md](agents/code-style.md) («CSS (BEM)», «Линтинг и типы», «Скрипты»): конвенция — подчёркивание ссылок и кнопок (переопределяемое) задаётся длинными свойствами: `text-decoration-line` для `none`/`underline`, `text-decoration-style` и `text-decoration-color` — для стиля и цвета; сокращённое `text-decoration` не используется ни в core, ни в хосте. Кроссбраузерность та же, что у базы: `text-decoration-line` — Chrome/Edge 87, Firefox 70, Safari 12.1, `text-decoration-thickness: from-font` — Chrome/Edge 89, Firefox 70, Safari 12.1.
- В скрипте `lint-static-check` корневого [package.json](package.json) добавлен `node ./tools/check-css-hex.js` — проверка уже была описана в конвенции и выполнялась на хосте через [tools/lib/lint-static-check.js](tools/lib/lint-static-check.js), но в цепочке site-core отсутствовала.

**Хост:** перепин на `1.15.0` и `npm install` (иначе `check-css-text-decoration` не приедет, а `.core.css` — это ссылки на установленный пакет, не на рабочее дерево core). В `src/client/css/**` заменить сокращённое `text-decoration: none|underline` на `text-decoration-line: none|underline`; там, где значение содержало несколько компонентов (`text-decoration: underline dashed`), разнести на `text-decoration-line` + `text-decoration-style`; отдельно стоящие `text-decoration-color`/`text-decoration-style` не трогать. `npm run lint` укажет точные строки (`file:line`). После правки — `version.CSS` +1 в `app/common/configure-site.js`.

## [1.14.1] - 2026-12-27

### Fixed

- [server/lib/dev-middleware.js](server/lib/dev-middleware.js): запрос пути, объявленного в `routes`, идёт диспатчеру раньше статики. Слой резолвит любой путь со статическим расширением из `public/` до диспатчера, а [tools/lib/build-static-pages.js](tools/lib/build-static-pages.js) пишет `/404.html` минифицированным — живой рендер затенялся собранным артефактом. Дальше артефакт воспроизводил сам себя: сборка берёт те же страницы этим же сервером. `/sitemap.xml` не затрагивалось: `.xml` нет в `STATIC_MIME_TYPES` ([common/lib/static-mime-types.js](common/lib/static-mime-types.js)). Побочно на хостах падали `registerMarkupValidationTests`: `html-validate` (`attr-quotes`) и [test-helpers/og-markup.js](test-helpers/og-markup.js) не видят атрибуты без кавычек. [test/server/dev-middleware.spec.js](test/server/dev-middleware.spec.js).
- [tools/lib/check-changelog-release.js](tools/lib/check-changelog-release.js): гейт молчит в stderr. В репозитории без `CHANGELOG.md` (хосты) `git show origin/main:CHANGELOG.md` печатал `fatal: path 'CHANGELOG.md' does not exist in 'origin/main'` при корректном `exit 0` — `runGit` заглушает поток ошибок. [test/tools/check-changelog-release.spec.js](test/tools/check-changelog-release.spec.js).

**Хост:** правок в коде нет — перепин на `1.14.1`; собранный `public/404.html` после первой сборки перезаписывается с живого рендера, и integration-спека с `registerMarkupValidationTests` перестаёт падать на `/404.html`.

## [1.14.0] - 2026-12-27

### Added

- [tools/check-changelog-release.js](tools/check-changelog-release.js) (логика — [tools/lib/check-changelog-release.js](tools/lib/check-changelog-release.js)): самопроверка CHANGELOG — правка не должна попадать в уже вышедшую секцию. Признак берётся из git самого core: `git show origin/main:CHANGELOG.md` (есть заголовок `## [X.Y.Z]` — релиз вышел, запись едет в том же коммите, что и bump `version`) и `git diff origin/main -- CHANGELOG.md` (какие строки добавлены правкой). Нарушения двух видов: дописывание в вышедшую секцию и новый заголовок, не равный `version` в `package.json` (секция готовящегося релиза без bump). Хенк, где удалено не меньше строк, чем добавлено, — правка текста, а не новая запись: исправить опечатку или битую ссылку в вышедшей секции можно в том же коммите. Проверка добавлена в `lint-static-check`, её гоняют и `npm run lint`, и pre-commit, и CI. [test/tools/check-changelog-release.spec.js](test/tools/check-changelog-release.spec.js) — десять кейсов на временном репозитории с подставленным `refs/remotes/origin/main`.
- [common/constants/cookie-consent.d.ts](common/constants/cookie-consent.d.ts): sidecar-декларации констант (`CookieConsentValue` — из [types/index.d.ts](types/index.d.ts)). `tsconfig.json` хоста мапит `#core/*` в `node_modules/site-core/**`, но `node_modules` исключён из программы, поэтому типы подпутей core приходят только из colocated `.d.ts`; без файла импорт констант из хост-спека падал с `TS7016` (тот же механизм, что у [common/constants/host-runtime-css.d.ts](common/constants/host-runtime-css.d.ts)).

### Changed

- Семейство cookie-consent разложено папками по имени фичи: `common/lib/cookie-consent-*.js` → [common/lib/cookie-consent/](common/lib/cookie-consent/) (`parse.js`, `script.js`, `storage-config.js`, `show-delay.js`, `reserve-inline.js`, `excluded-path.js`, `texts.js`), `client/lib/cookie-consent-storage.js` / `client/lib/cookie-consent-reserve.js` / `client/lib/init-cookie-consent.js` → [client/lib/cookie-consent/](client/lib/cookie-consent/) (`storage.js`, `reserve.js`, `init.js`). Модуль только с константами остаётся в `common/constants/` (конвенция 1.13.0), но слово из имени каталога в файле не повторяется: `common/constants/cookie-consent-constants.js` → [common/constants/cookie-consent.js](common/constants/cookie-consent.js). Sidecar-типы переехали вместе, у файлов на уровень глубже пересчитан `/// <reference path`; спеки зеркалят новые пути (`test/lib/cookie-consent/*.spec.js`, `test/client/cookie-consent/*.spec.js`) и suite-имена. Содержимое модулей то же, кроме спецификаторов импорта; шаблоны `common/templates/cookie-consent*.js` не переименованы — это лицо API для хостов. Конвенция — [agents/code-style.md](agents/code-style.md) («Архитектура site-core»), зеркало путей спеков — [agents/testing.md](agents/testing.md).
- [agents/workflow.md](agents/workflow.md) («CHANGELOG.md»): признак готовящегося релиза определён через git самого site-core — `git show origin/main:CHANGELOG.md` и сравнение `version` в рабочем дереве с версией на `origin/main`; локальные `git tag -l` / `git describe` отстают от origin и ничего не доказывают, состояние хоста сигналом не считается (пока правки хоста не закончены, core может уйти вперёд на несколько релизов). Плюс жёсткая остановка: готовящегося релиза нет — в CHANGELOG не писать и версию не поднимать, спросить пользователя, и ссылка на гейт. В [AGENTS.md](AGENTS.md) строка раздела дополнена.

**Хост:** правки в одном файле — `test/client/cookie-consent-reload.spec.js`: `#core/client/lib/init-cookie-consent.js` → `#core/client/lib/cookie-consent/init.js` и `#core/common/constants/cookie-consent-constants.js` → `#core/common/constants/cookie-consent.js`. Перепин на `1.14.0`; `version.CSS`/`version.JS` не двигать: содержимое модулей то же, а `?core=X.Y.Z` в query бандла ([common/lib/asset-version.js](common/lib/asset-version.js)) меняется вместе с пином.

## [1.13.0] - 2026-12-27

### Added

- [common/constants/cache-control.js](common/constants/cache-control.js): контракт «ответ персонализирован» в одном месте — `PRIVATE_NO_STORE` (`private, no-store`) для SSR-ответа и `NON_CACHEABLE_DIRECTIVE_PATTERN` (регулярное выражение по `max-age=0|no-cache|no-store|private`), которое интерполяцией попадает в генерируемый `/sw.js`. До этого слой service worker не знал про авторизацию: HTML кэшировался stale-while-revalidate независимо от того, чей это рендер.

### Changed

- [server/lib/route-dispatcher.js](server/lib/route-dispatcher.js): ответы админки (`/admin`, `/admin/*`) и авторизованного рендера отдаются с `Cache-Control: private, no-store` — по тому же признаку, что уже ограничивал серверный `pages-cache` (`needCache = hasPagesCache && !isAuthorized && !isAdmin && …`); заголовок ставится и на раннем 302 с админских путей. Публичные страницы остаются без директивы, чтобы worker продолжал отдавать их офлайн.
- [common/lib/service-worker-script.js](common/lib/service-worker-script.js): `cache.put` только для ответов, прошедших `isStorableResponse` (`ok`, не redirect, кэшируемый `Cache-Control`); `readCached` убирает из кеша записи с некэшируемым заголовком, оставшиеся от прежней версии скрипта, а фоновое обновление удаляет запись адреса, если свежий ответ некэшируемый (иначе после логина продолжал отдаваться ранее сохранённый гостевой снимок — `cache.put` его не перезаписывал). Раньше снапшот аутентифицированной страницы, попав в кеш, отдавался **до** обращения к сети: после логаута открывался закешированный `/admin`, после логина — публичная страница без админ-навигации, а «сброс кеша» в админке не трогал браузерный кеш. Условие `!response.redirected` заодно убирает `TypeError` из `Cache.put` на redirected-ответе (например, после `rewrite ^/(.*)/$ → /$1` на nginx).
- [common/lib/asset-version.js](common/lib/asset-version.js), [common/lib/service-worker-script.js](common/lib/service-worker-script.js): импорт сгенерированного `site-core-version.js` через `#core/common/generated/…` вместо относительного `../generated/…` — по конвенции «Импорты внутри site-core» (`agents/code-style.md`); алиас разрешается и в Node (собственный `imports` core), и в бандле (`config/rolldown.base.js` → `'#core/': 'site-core/'`).
- [agents/code-style.md](agents/code-style.md), [agents/testing.md](agents/testing.md): модули только с константами — в `common/constants/` (spec — в `test/constants/`); с функцией — в `common/lib/`.
- [agents/code-style.md](agents/code-style.md) («TypeScript»): конвенция — не ставить `@ts-nocheck`, подавлять точечно `// @ts-expect-error` с указанием причины.
- Долг директив закрыт в этом же релизе: `// @ts-nocheck` снят со всех 18 проверяемых файлов (17 спеков `test/client/` и [test/server/picture-proxy.spec.js](test/server/picture-proxy.spec.js)) и убран из [config/app.host.example.js](config/app.host.example.js) — в core файл исключён из `tsconfig.json`, а в хосте его копию проверять нужно, и директива заглушила бы точку входа. Аудит перед правкой давал 155 ошибок: типы `happy-dom` vs `lib.dom` 40, `delete globalThis.…` 36, `… | null` из `querySelector` 34, остальное — аннотации и свойства вне типов DOM.
- [test-helpers/dom-fixture.js](test-helpers/dom-fixture.js): `setupDomFixture` возвращает окно из `lib.dom` (`Window & typeof globalThis`) — расхождение классов happy-dom покрывается приведением в одном месте, а не в каждом спеке; принимает `settings` (тип опций вынесен в [types/dom-fixture.d.ts](types/dom-fixture.d.ts) → `DomFixtureOptions`), раньше список был фиксирован; `teardownDomFixture` снимает все восемь глобалей, которые проставил, а не только `window`/`document`. Спеки переведены с ручного `new Window()` + `globalThis.window = …` + `delete globalThis.…` на фикстуру; элементы сужаются `assert.ok(el instanceof window.HTMLElement)` (`window.` — потому что фикстура экспортирует лишь часть конструкторов в глобали), заглушка `fetch` возвращается снимком вместо `delete`. Конвенция — в [agents/testing.md](agents/testing.md).
- Тесты перестали просить у `setSiteConfig` поле `isDev` ([test/client/css.spec.js](test/client/css.spec.js), [test/client/editor.spec.js](test/client/editor.spec.js)): `SiteConfigPatch` сознательно его исключает, так как `setSiteConfig` пересчитывает флаг из `process.env.DEV` — нужная ветка задаётся окружением, а не патчем.
- [agents/workflow.md](agents/workflow.md): в «Прод хоста (nginx)» — буллет про персональный HTML и проверка `curl -I https://<host>/admin`; `proxy_pass` настраивать не нужно, nginx передаёт заголовок бэкенда как есть.
- Тесты: [test/constants/cache-control.spec.js](test/constants/cache-control.spec.js) — паттерн по директивам; [test/lib/service-worker-script.spec.js](test/lib/service-worker-script.spec.js) — сгенерированный скрипт прогоняется на настоящих `Request`/`Response` с заглушками `self`/`caches`/`fetch` (персональный HTML не сохраняется и не отдаётся из кеша, публичный остаётся SWR, ставший приватным адрес вытесняется из кеша, статика с `no-cache` не попадает в cache-first); в [test/server/route-dispatcher.spec.js](test/server/route-dispatcher.spec.js) — заголовок на админке/авторизованном рендере и его отсутствие на публичной странице.

**Хост:** правок в коде нет — перепин на `1.13.0` и `npm run build` (он перезапишет `public/sw.js`). Динамическому хосту убедиться, что nginx не перекрывает заголовок своим `add_header Cache-Control` в `location /`.

## [1.12.2] - 2026-12-26

### Fixed

- [config/nginx.host.example.conf](config/nginx.host.example.conf): в CSP уровня `server` добавлены `frame-src 'self' mc.yandex.ru` и `wss://mc.yandex.ru` в `connect-src`. Правка 1.12.1 была неполной: помимо `tag.js`, Метрика встраивает iframe `https://mc.yandex.ru/metrika/match.html` (кросс-домен матчинг) — он глушился `default-src 'self'` как `frame-src` (ошибка «blocked loading resource (frame-src) … match.html»), и открывает WebSocket `wss://mc.yandex.ru/solid.ws` — его не пропускал `connect-src`, потому что scheme-less host `mc.yandex.ru` на `https`-странице разворачивается только в `https://` и не покрывает `wss://` (ошибка «blocked loading resource (connect-src) … wss://mc.yandex.ru/solid.ws»). Утверждение 1.12.1 «`frame-src` не нужен, фреймы не встраиваются» неверно — Метрика сама создаёт вложенный frame. **Хост:** в `tools/prod/main.conf` статик-хостов в server-level CSP дополнить `connect-src` значением `wss://mc.yandex.ru` и добавить `frame-src 'self' mc.yandex.ru`; `location ^~ /__` остаётся строгим. Применить вручную (`nginx -t && nginx -s reload`) и проверить консоль без ошибок CSP на живом домене.

## [1.12.1] - 2026-12-26

### Fixed

- [config/nginx.host.example.conf](config/nginx.host.example.conf): `Content-Security-Policy` уровня `server` дополнен `mc.yandex.ru` в `script-src`, `connect-src` и `img-src`. Без домена `script-src 'self'` блокировал `https://mc.yandex.ru/metrika/tag.js` — ошибка «Refused to execute script … (script-src-elem)»; тот же `default-src 'self'` не пропускал репорт hit'ов (XHR/beacon — `connect-src`) и image-фолбэк (`img-src`), поэтому ослабления одной директивы не хватало. Метрика грузится только клиентским init ([`client/lib/init-yandex-metrika.js`](client/lib/init-yandex-metrika.js) → [`client/lib/load-script.js`](client/lib/load-script.js)), поэтому `mc.yandex.ru` нужен на обычных страницах, а в `location ^~ /__` (`internal`) заголовок остаётся строгим. `frame-src`/`child-src` не добавлены: фреймы на сайт не встраиваются, `default-src 'self'` для них достаточно. **Хост:** прод-конфиг (`tools/prod/main.conf`) живёт в git хоста и эталон автоматически не подхватывается — добавить те же три директивы вручную, затем `nginx -t && nginx -s reload` (деплой конфиг не применяет); проверить `curl -I https://<host>/` и попадание визита в счётчик.

## [1.12.0] - 2026-12-26

### Added

- [`.gitattributes`](.gitattributes) — `* text=auto eol=lf` (LF и в индексе, и в checkout), `binary` для изображений/шрифтов/архивов (в наборе есть `*.avif` — он отслеживается в хостах) и `eol=crlf` для `*.bat`/`*.cmd`. `end_of_line = lf` в `.editorconfig` описывает редактор, а не индекс: без git-правила CRLF попадает в коммит и остаётся в репозитории — в core такой файл один (`*.conf`), в хостах до 15. Копия приезжает вместе с пином в `node_modules/site-core/.gitattributes`. **Хост:** скопировать `.gitattributes` в корень и коммитить (symlink не подходит: Git читает атрибуты при checkout и `add`, то есть до `npm install`), затем разово `git add --renormalize .` — меняется только перенос строк. У текущих четырёх файл создан; текстовые файлы с CRLF в индексе остались только в raskatov.efiand.ru (15: `.serena/**`, `AGENTS.md`, `agents/*.md`) да в efiand.ru (один `.serena/.gitignore`) — renormalize за тобой. [`agents/workflow.md`](agents/workflow.md) («Gitattributes»), [`agents/code-style.md`](agents/code-style.md) («Линтинг и типы»), [`docs/migration.md`](docs/migration.md) («Git-атрибуты»).

### Changed

- Markdownlint (пресет [`config/markdownlint.core.jsonc`](config/markdownlint.core.jsonc), [`tools/lib/lint-markdown.js`](tools/lib/lint-markdown.js)): `ignores` — `[".serena/**"]` (в 1.11.0 был пуст). Служебные памяти Serena перегенерируются инструментом, их разметку авторы репозитория не контролируют. Список повторяется отрицаниями в аргументах: `markdownlint-cli2` объединяет `config` по одному правилу, а `ignores` собственным файлом хоста заменяет целиком — на командной строке его не переопределить. В [`.vscode/settings.json`](.vscode/settings.json) добавлен `markdownlint.configPointer: "/config"` — пресет является файлом опций `markdownlint-cli2`, правила лежат во вложенном объекте `config`. Чтение `ignores` — через `jsoncParse` (`markdownlint-cli2/parsers/jsonc`), ambient-объявление в [`types/toolchain.d.ts`](types/toolchain.d.ts); тесты — [`test/tools/lint-markdown.spec.js`](test/tools/lint-markdown.spec.js). Документировано в [`agents/code-style.md`](agents/code-style.md) («Markdown») и [`agents/workflow.md`](agents/workflow.md) («Markdownlint»). **Хост:** правок не требует — после обновления пина памяти `.serena` не линтятся, редактор видит тот же набор, что и CLI.
- Хостовый `.gitignore` сведён к [`config/gitignore.host.example`](config/gitignore.host.example): raskatov.efiand.ru и well.efiand.ru получили строку `logs`, well.efiand.ru — `app/__`, efiand.ru — `tmp`, порядок строк `public/*` выправлен, в шапке — отсылка на эталон (как у aromachef.ru). Три файла стали идентичными, host-only строки aromachef.ru (`dump.sql`, `pictures`, `public/vendors`) не затронуты; отслеживаемых файлов под новыми игнорами нет. В эталон добавлена шапка о том, что `.gitattributes` коммитится (в отличие от symlink-артефактов postinstall). **Хост:** правка только в репозиториях хостов.

## [1.11.0] - 2026-12-26

### Added

- [`tools/check-rolldown-wasm-lockfile.js`](tools/check-rolldown-wasm-lockfile.js) (логика — [`tools/lib/check-rolldown-wasm-lockfile.js`](tools/lib/check-rolldown-wasm-lockfile.js)) — самопроверка lockfile: если у записи `@rolldown/binding-wasm32-wasi` остались заявленные `dependencies` — `@emnapi/*`, `@napi-rs/wasm-runtime`, `@tybys/wasm-util` (набор задаёт сама обёрта) — без соответствующих записей в `packages`, `npm ci` упадёт ещё до postinstall («Missing: … from lock file») — скрипт именует потерянные пакеты и указывает починить lockfile установкой. Подключена к `lint` / `lint:fix` (`site-core-lint` → `runLintStaticCheck`, плюс `lint-static-check` в `package.json` core) и к концу `npm run upgrade`. Lockfile скрипт **не правит**: дописанные в обход реального дерева записи расходятся с `node_modules`. **Хост:** включать нечего — проверка приходит вместе с `site-core-lint` после обновления пина.
- [`.nvmrc`](.nvmrc) — версия Node.js в одном месте: `actions/setup-node` в [`.github/workflows/ci.yml`](.github/workflows/ci.yml) читает её через `node-version-file: .nvmrc`, `node-version` в workflow больше не дублируется. **Хост:** нужен `.nvmrc` в корне репозитория — правка `host-ci.yml` ниже.
- Markdown-линтер: пресет [`config/markdownlint.core.jsonc`](config/markdownlint.core.jsonc), логика [`tools/lib/lint-markdown.js`](tools/lib/lint-markdown.js) (`buildMarkdownArgv` + `runMarkdownLint` через программный `main` `markdownlint-cli2`; без явных `logMessage`/`logError` он молчит — код возврата есть, строк нет) и CLI [`tools/lint-markdown.js`](tools/lint-markdown.js). Зависимость `markdownlint-cli2` 0.25.0 — в `dependencies` (не в `devDependencies`, как весь тулчейн core), поэтому доезжает до хостов тем же пином; типы — ambient-объявление в [`types/toolchain.d.ts`](types/toolchain.d.ts). Набор правил — как у `@mote-js/conventions` (`MD004` dash, `MD007` 2, `MD012` 1, `MD022` 1/1, `MD024` `siblings_only` под Keep a Changelog, `MD029` ordered, `MD013` off) с местной поправкой **`MD010` + `code_blocks: false`**: примеры кода набраны по конвенции языка-образца (JS — табы, `indentStyle: "tab"` в `biome.core.json`), чтобы скопированный в `app/*.js` блок не требовал переформатирования; проза и списки от табов чистятся по-прежнему. Игнорирование — `gitignore: true` (чего Git не следит, то линтер не читает), отдельный `ignores` пуст. Подключено к `lint` / `lint:fix` в core и к `site-core-lint` ([`tools/lint.js`](tools/lint.js)); тесты — [`test/tools/lint-markdown.spec.js`](test/tools/lint-markdown.spec.js). Документировано в [`agents/code-style.md`](agents/code-style.md) («Markdown») и [`agents/workflow.md`](agents/workflow.md) («Markdownlint»); правок в существующий markdown не потребовалось, кроме двух реальных дефектов, которые правило и поймало (строка из двух ячеек в трёхколоночной таблице `agents/workflow.md`, разобранная backtick-секция в `agents/code-style.md`). Редактор видит тот же набор: `markdownlint.configFile` в [`.vscode/settings.json`](.vscode/settings.json) и рекомендация `davidanson.vscode-markdownlint` в [`.vscode/extensions.json`](.vscode/extensions.json). **Хост:** скрипты и конфиги менять не нужно — пресет передаётся абсолютным `--config` из зависимости, symlink или копия в корне не требуются (свой `.markdownlint-cli2.jsonc` — способ переопределить правило). После обновления пина — один раз `npm run lint:fix`: `--fix` чинит маркеры списков, пустые строки вокруг заголовков/списков и финальный перевод строки. На текущих четырёх хостах правка уже применена (44 fix в 9 файлах, 30 в 6, 6 в 1, у четвёртого — ноль).

### Changed

- [`tools/lint.js`](tools/lint.js): типографическая проверка `app/` — в обеих ветках: `lint` проверяет, `lint:fix` (`site-core-lint --write`) фиксирует. Ранее [`tools/check-typography.js`](tools/check-typography.js) запускался только из `lint:fix`, поэтому CI (`npm run lint`) нарушений не видел, а pre-commit падал на тексте, который умеет править только человек. **Хост:** скрипты `lint` / `lint:fix` менять не нужно — после обновления пина прогнать `npm run lint:fix` (CI-шаг Lint начинает ловить типографику, а `lint:fix` теперь правит тексты `app/`). Эталон [`config/package.host.example.json`](config/package.host.example.json) дополнен строкой `"lint": "site-core-lint"` (для новых миграций).
- [`tools/check-typography.js`](tools/check-typography.js): логика — в [`tools/lib/check-typography.js`](tools/lib/check-typography.js), CLI — тонкая обёртка; флаг `--write` применяет автофикс. В исходник пишутся только замены равной длины, позиция которых восстанавливается до символа в файле: неразрывный пробел («висячие» союзы/предлоги, частица «не»), тире вместо дефиса, «…» вместо `"..."`. Замены другой длины (пробел в «Л.Н. Толстой», «20 %»), схлопнутные пробельные runs, текст, не совпадающий с исходным участком (HTML-сущности, починенная DOM разметка), и литералы с `<`, `>` или `&` (разметка, селекторы, URL с параметрами) остаются в репорте с пометкой `— только вручную`.
- Обновление зависимостей (`npm run upgrade`): мажоры `jsdom` 31.3.0, `cssnano` 10.2.0, `happy-dom` 21.0.4, `html-minifier-terser` 8.0.0, `postcss-cli` 12.0.0, `postcss-import` 17.0.1; миноры `@biomejs/biome` 2.6.12, `posthtml-bem-linter` 1.1.0, `rolldown` 1.6.0, `typescript` 7.1.2, `html-validate` 11.30.0, `typograf` 7.9.1, `tinymce` 8.12.0, `mysql2` 3.27.0, `dompurify` 3.5.2, `@dotenvx/dotenvx` 2.38.2, `sharp` 0.35.6, `postcss` 8.5.35, `@types/node` 26.6.12; патчи `@fastify/pre-commit` 2.2.2, `bcrypt-ts` 9.0.3, `fast-xml-validator` 1.4.4, `postcss-sort-media-queries` 6.7.2, `@types/postcss-url` 10.0.5. `html-minifier-terser` 8 сохраняет default-экспорт с `minify`, везёт собственные типы и не переименовывает опции из `MINIFIER_CONFIG` — [`server/lib/minify-html.js`](server/lib/minify-html.js) не изменён. **Хост:** после обновления пина — `npm install`, затем `npm run lint:fix`: Biome 2.6 может добавить правки по assist-правилам, а typograf 7.9 — новые типографические нарушения в `app/`. Кроме того Biome 2.6 даёт предупреждения, которых на 2.5.8 не было (проверено бинарем хоста): `noDescendingSpecificity` в CSS и `noUntrustedLicenses` в `package.json` — обе severity warn, `lint` не ломают — `noDescendingSpecificity` закрыт переносом блоков CSS (ниже), `noUntrustedLicenses` выключен (ниже); в хостовом CSS предупреждения возможны.
- [`.github/workflows/host-ci.yml`](.github/workflows/host-ci.yml): Node.js ставится из `.nvmrc` вызывающего репозитория (`node-version-file`) — одна схема с CI самого core. Input `node_version` (default `24`) удалён: ни один caller его не передавал, а две точки задания версии (input манифеста и `.nvmrc` хоста) расходятся молча. **Хост:** закоммитьте `.nvmrc` (у текущих четырёх — `24`) **до** bump-а пина на 1.11.0, иначе `setup-node` падает на отсутствующем файле; `node-version` в хостовом `ci.yml` не нужен — шаги выполняет reusable workflow. [`config/ci.host.example.yml`](config/ci.host.example.yml) и [`docs/migration.md`](docs/migration.md) дополнены этим требованием.
- [`tools/lib/vendor-resolver.js`](tools/lib/vendor-resolver.js): `posthtml-bem-linter` — `dist/index.js` вместо `index.js`. В 1.1.0 пакет переписан на TypeScript и собирается в `dist/` (`exports["."]` → `./dist/index.js`), корневого `index.js` больше нет. Карта `PKG_ENTRIES` обходит `exports` (в этом смысл резолвера — взять файл из hoisted `node_modules` хоста), поэтому голый импорт падал с `ERR_MODULE_NOT_FOUND`; в самом core этого не видно — там импорт идёт через `exports`, и тесты оставались зелёными. В [`test/tools/vendor-resolver.spec.js`](test/tools/vendor-resolver.spec.js) — проверка каждой записи карты против установленного дерева. **Хост:** правок не требует, карта приедет вместе с пином.
- [`tools/lib/upgrade.js`](tools/lib/upgrade.js): `findForeignLockfiles` — перед шагом `update-browserslist-db` предупреждает, если рядом с `package-lock.json` лежат `pnpm-lock.yaml`, `yarn.lock`, `bun.lock` или `bun.lockb`. Утилита выбирает пакетный менеджер по факту наличия lock-файла и проверяет pnpm/bun раньше npm, флага «принудить npm» нет: чужой lock уводит обновление `caniuse-lite` в другой менеджер, а pnpm 12 падает на `ERR_PNPM_IGNORED_BUILDS` и обрывает `npm run upgrade` до wasm-самопроверки, `runHostPostinstall` и upgrades GitHub Actions — успевая перевести `node_modules` на симлинки в `.pnpm`. **Хост:** скрипты менять не нужно; если в корне хоста есть чужой lock — удалите его, иначе `caniuse-lite` обновится мимо `package-lock.json`.
- [`config/biome.core.json`](config/biome.core.json): `suspicious.noUntrustedLicenses` — **off**. Правило включилось само при переходе на Biome 2.6 (`domains.project: "all"`) и ругалось на git-зависимости без поля `license`, то есть на `site-core` в каждом хостовом `package.json`. Списком `allow` его не заглушить: `allow` матчит только разбираемые SPDX-идентификаторы (`UNLICENSED` — да), а `tinymce` заявляет `SEE LICENSE IN license.md` — неразбираемая строка; ни точное совпадение, ни другой регистр, ни `license.md`, ни `LicenseRef-…` предупреждение не убирают (проверено на 2.6.11). Цена решения — теряется сигнал о copyleft-зависимостях. Гигиену лицензий закрывают поля `license` в наших пакетах: `"license": "UNLICENSED"` в [`package.json`](package.json) core остаётся как метаданные npm (не как сигнал Biome), `posthtml-bem-linter` опубликован с `MIT` (1.1.0). **Хост:** ничего не менять — предупреждения уходят вместе с пином; собственный `"license"` в хосте не нужен.
- [`client/css/blocks/content.core.css`](client/css/blocks/content.core.css) и [`client/css/common/forms.core.css`](client/css/common/forms.core.css): порядок правил — специфичность в файлах больше не понижается, `noDescendingSpecificity` (Biome 2.6) молчит. В `content.core.css` модификаторы `--prose` / `--poem` перенесены сразу после правил, которые они переопределяют (при равной специфичности победу по-прежнему даёт порядок источника), а структурные `.content ol:has(li:nth-child(10)) …` — после `.content picture:first-child + …`; в `forms.core.css` `select {}` и `textarea {}` — до `:focus` / `:user-invalid`. Состав и значения объявлений не менялись — перенос блоков, сверен построчно (отличия от предыдущей редакции только в двух комментариях). **Хост:** после обновления пина — bump `version.CSS` в `app/common/configure-site.js`, иначе браузеры продолжат отдавать старый бандл.

### Fixed

- [`tools/lint.js`](tools/lint.js): `site-core-lint --write` прокидывает `--write` в `biome check` — ранее флаг вырезался из аргументов Biome, поэтому `lint:fix` только репортил fixable-диагностику (assist `useSortedKeys`, `useSortedProperties`, `organizeImports`) без применения правок («No fixes applied»). **Хост:** правки Biome теперь применяются; после обновления пина прогнать `npm run lint:fix`.

### Removed

- Костыль восстановления rolldown wasm-поддерева в lockfile: модуль логики, CLI и вызовы в `runHostPostinstall`, `runUpgrade` и `reinstallSiteCore`, npm-скрипт `postinstall` в `package.json` core, пред-`npm ci` шаг в [`host-ci.yml`](.github/workflows/host-ci.yml). Причина: `@rolldown/binding-wasm32-wasi` начиная с `rolldown` 1.5 объявляет только `@oxc-project/types` — поддерева `@emnapi/*`, которое вырезал npm, больше нет; а `npm ci` ломает только **частичный** вырез (проверено на npm 11.16: lock с обёртой без emnapi-записей падает, lock вообще без обёрты — проходит). Заменяется самопроверкой (см. `Added`). **Хост:** шаг `Restore rolldown wasm lockfile entries` исчезает из CI вместе с пином reusable workflow; в self-contained `ci.yml` (хосты до шага 3 миграции) такой шаг удалить вручную; собственных `rolldown` / `@emnapi/*` в `package.json` хостов нет, `site-core-postinstall` продолжает ставиться.

## [1.10.3] - 2026-12-20

### Changed

- [`client/css/common/global.core.css`](client/css/common/global.core.css): `._separated`/`._separated-lg` — с `!important`. **Хост:** собственные `._separated`-правила не нужны; микс теперь побеждает внутренний ритм блока (`.content p:not(:first-child)`), раньше специфичность (0,2,1) перебивала хелпер (0,1,0) и разделитель сцен схлопывался.
- [`client/css/blocks/content.core.css`](client/css/blocks/content.core.css): внутри `--prose` межэлементный ритм гасится (`--content-spacing: 0` на модификаторе) — разделителем абзацев служит абзацный отступ, `margin-top` сверху лишь разрывает выровненный текст. Выравнивание `--prose` — через переменную `--content-prose-text-align` (дефолт `justify`). **Хост:** raskatov.efiand.ru — `--content-prose-text-align: start` в рукописи (там не было `justify`) и `--content-spacing: 0` в обеих редакциях (строки стихов и сказок идут впритык, разделитель — `._separated`); у aromachef.ru `--prose` не используется, его ритм `1rem` не затронут.
- Хосты не держат стилей по классу `.content`: raskatov.efiand.ru — `src/client/css/blocks/content.css` и `manuscript/blocks/content.css` удалены, роль узла в потоке — БЭМ-миксы родительского блока в `layout.css` обеих редакций (`.layout__text` — `flex-grow: 1` и print-склейка, `.layout__verse` — `display: table; margin-inline: auto`), efiand.ru — карточка переехала в собственный блок `blocks/card.css` (`.content card` в `app/server/routes/privacy.js`). `.content--intro` (позиционный `margin-bottom`) не вводится: разрыв после блока задаёт следующий элемент (в рукописи — `.layout__text + .layout__title { margin-top: 1.5rem }` в `manuscript/blocks/layout.css`); у блока `.content` внешних маржинов нет ни в одном хосте.

## [1.10.2] - 2026-12-20

### Added

- [`client/css/common/global.core.css`](client/css/common/global.core.css): базовая нормализация — reboot-слой (`html` c `--scroll-behavior`/`--transition` + `@media (prefers-reduced-motion)`, `body { margin: 0; text-wrap: pretty }`, `p`/`ul, ol` с обнулёнными отступами) и база тегов `a, button { color: inherit; text-decoration-thickness: from-font; text-decoration-skip-ink: none }` (единая толщина и skip-ink подчёркивания во всех браузерах; проявлялось на кнопке «Настройки cookie» — `[data-cookie-consent-settings]`), `img { max-width: 100%; height: auto }`. **Хост:** `@import url("common/global.core.css")` в `main.css` **перед** `common/global.css` — база идёт первым слоем, host-слой (`global.css`) переопределяет базу (цвет ссылки, линия подчёркивания); нормализация и `thickness`/`skip-ink` в хостовых и классовых стилях не дублируются (у efiand.ru и raskatov.efiand.ru порядок импортов выровнен, у well.efiand.ru и aromachef.ru импорт добавлен).
- [`tools/check-typography.js`](tools/check-typography.js) — типографическая проверка текстов хоста: string-литералы `app/**/*.js` сверяются с typograf (зависимость core, те же правила, что у `prepareText`) — «висячие» союзы/предлоги без неразрывного пробела, дефисы, кавычки; template-литералы, начинающиеся с `<`, разбираются как HTML (JSDOM — только текстовые узлы); пробелы нормализуются до сравнения. Встроена в `site-core-lint --write` ([`tools/lint.js`](tools/lint.js)) — часть `lint:fix`; в site-core проверка пропускается (нет `app/`).
- [`config/nginx.host.example.conf`](config/nginx.host.example.conf) — эталон nginx-конфига static-деплоя хоста (`tools/prod/main.conf`): `location ^~ /__` + `error_page`, `location = /sw.js` с `expires -1`, явное повторение заголовков безопасности внутри location. Деплой nginx не перезапускает — применение вручную (`nginx -t && nginx -s reload`). Эталон добавлен в таблицу «Файлы конфигурации хоста» README, в [`docs/migration.md`](docs/migration.md) и в раздел «Прод хоста (nginx)» / таблицу миграции [`agents/workflow.md`](agents/workflow.md).
- [`client/css/blocks/content.core.css`](client/css/blocks/content.core.css) — универсальный блок простого контента `.content`: внутренняя стилизация вложенных тегов (маркеры `ul`/`ol` через `::before` вне текстового потока — приём aromachef, вертикальный ритм, отступы заголовков) и модификаторы внутреннего поведения `--prose`/`--poem`/`--centered` (эм-тире как инлайновый маркер записан ниже универсальных маркеров при той же вложенности — победа по порядку источника при равной специфичности). Внешняя геометрия (контейнер/карточка, `flex-grow`, позиционные margin) — не в core, на хостах как БЭМ-микс. Кастомизация внутреннего — через контракт переменных `--content-font-family`/`--content-font-size`/`--content-spacing`/`--content-heading-margin-bottom`/`--content-heading-margin-top`/`--content-poem-indent`. **Хост:** `@import url("blocks/content.core.css")` в `main.css`; хостовые `blocks/content.css` сводятся к импорту и переменным (raskatov — обе редакции; efiand — карточка как host-микс; well — класс `content` на privacy-секцию). `.content--centered` raskatov (основной и manuscript) дублирует модификатор — убрать `text-align`/`hyphens`/`text-wrap`, в основной оставить `flex-grow: 0`.
- [`client/css/common/forms.core.css`](client/css/common/forms.core.css) — opt-in нормализация форм (не БЭМ-блок, поэтому в `common/`, а не в `blocks/`) (`input`/`select`/`textarea`: box-sizing, обнуление, обводки focus/invalid, placeholder, appearance-ресеты) и формные хелперы `._error`/`._required::after` (цвет через общехостовую `--color-red`). База кнопки (шрифт/маржины/курсор/выделение) — в `global.core.css`, здесь не дублируется. Отличия по хостам — переменные `--input-font-family`/`--input-padding`/`--input-outline-color`/`--input-outline-focus-color`/`--input-outline-invalid-color` (префикс `--input-`: `select` и `textarea` — частные случаи поля ввода). **Хост:** `@import url("common/forms.core.css")` только у хостов с формами.
- [`client/css/common/global.core.css`](client/css/common/global.core.css): дополнения — `[hidden] { display: none !important }` (гарантирует сокрытие поверх авторского `display` и заменяет поштучные guards вида `.block[hidden]`; прецедент — raskatov `.text-link[hidden]`), база кнопки `button { margin: 0; font: inherit; cursor: pointer; user-select: none }` (фон/паддинги/бордеры со скруглением хосты назначают сами), дисплей изображений `img { display: block }` и `picture, source { display: contents }`, слой хелперов (классы после тегов, по алфавиту) `._separated`/`._separated-lg`/`._small`/`._visually-hidden` с переменными `--separated-margin`/`--separated-margin-lg`/`--small-font-size`/`--small-line-height`, сброс заголовков `h1`–`h6 { margin: 0; text-wrap: balance }` (по normalize.css платформы; ритм — в `content.core.css`). Порядок файла: теги → классы-хелперы → `@media`. **Хост:** дубли `._visually-hidden` (aromachef, well) и мёртвые `._centered`/`._hidden` (aromachef) удаляются, живые хелперы переезжают в core; сбросы заголовков становятся излишними — у aromachef margin-часть `h1, h2` в `global.css`, у efiand `.content h1 { margin-top: 0 }`; `text-wrap: balance` заголовков теперь в core — убрать у aromachef `.page-section__title` (`h1`) и у raskatov в `reboot.css` (`h1, h2`).
- [`common/constants/host-runtime-css.js`](common/constants/host-runtime-css.js) (и colocated `.d.ts`): константы `CORE_CONTENT_CSS_REL`/`CORE_FORMS_CSS_REL`/`HOST_CONTENT_CSS_REL`/`HOST_FORMS_CSS_REL`; [`tools/lib/link-dev-config.js`](tools/lib/link-dev-config.js) — `content` и `forms` в `HOST_CORE_CSS_LINKS` (symlink создаётся postinstall после публикации версии и обновления пина хоста).

### Changed

- Скрипт `lint-format` переименован в `lint:fix` — core (scripts + `pre-commit`), хосты (scripts + `pre-commit`), эталон [`config/package.host.example.json`](config/package.host.example.json) и доки. Состав: `lint-static-check` + `biome check --write` + `check-typography` (тексты `app/` хоста; в core — пропускается). **Хост:** переименовать обе строки в `package.json` до следующего коммита — hook pre-commit вызывает скрипт по имени.
- [`common/templates/page.js`](common/templates/page.js): параметры `createRenderPage` `defaultOgImage`/`defaultOgImageHeight`/`defaultOgImageWidth` переименованы в `ogImage`/`ogImageHeight`/`ogImageWidth` — публичное имя совпадает с `renderPage` (алиас `site*` — значение уровня сайта, дефолт для постраничного override; то же для `faviconPrefix`); [`types/view.d.ts`](types/view.d.ts) — поля `CreateRenderPageOptions`. **Хост:** raskatov.efiand.ru — переименовать в `app/server/lib/page.js`.
- [`common/templates/page.js`](common/templates/page.js): дефолт `ogImage` — `/images/og.webp` (1200×630) вместо `/web-app-manifest-512x512.png` (512×512), дефолты `ogImageHeight`/`ogImageWidth` — 630/1200. **Хост:** `createRenderPage` без явных `ogImage*` требует `public/images/og.webp` (1200×630) в репозитории; хосты с явными значениями не затронуты. [`config/app.host.example.js`](config/app.host.example.js) — явные `ogImage*` убраны, опирается на дефолт.
- [`common/templates/page.js`](common/templates/page.js): пустой `documentTitleSuffix` не добавляется к `<title>` / `og:title` (результат прежний — конкатенация пустой строки).

## [1.10.1] - 2026-12-19

### Added

- [`agents/workflow.md`](agents/workflow.md): раздел «CodeGraph (MCP)» — структурная навигация через `codegraph_explore`; индекс `.codegraph/` локален и self-ignored (собственный `.gitignore`).

### Changed

- [`config/gitignore.host.example`](config/gitignore.host.example): строки `public/cookie-consent.js` и `public/sw.js` — пишутся статической сборкой, в git не коммитятся.
- [`agents/code-style.md`](agents/code-style.md): уточнение конвенции cookie-баннера — атрибут `data-layout` ставится на scroll-контейнере хоста (flex-колонка или элемент с `overflow-y`), куда вставляется spacer.
- [`AGENTS.md`](AGENTS.md): строка роутера `agents/workflow.md` — «Serena и CodeGraph (MCP)».
- [`agents/workflow.md`](agents/workflow.md): строка «Агентские конвенции» в таблице миграции consumer-проекта — роутер `AGENTS.md` хоста + host-only правила в `agents/`.

## [1.10.0] - 2026-12-19

### Changed

- Агентские правила переехали из `.cursor/rules/*.mdc` в каталог [`agents/`](agents/) (`communication.md`, `code-style.md`, `privacy.md`, `testing.md`, `workflow.md`); [`AGENTS.md`](AGENTS.md) в корне — тонкий вход-роутер (Qoder подхватывает AGENTS.md автоматически, содержимое не дублирует).
- [`tools/lib/link-dev-config.js`](tools/lib/link-dev-config.js): postinstall хоста создаёт junction `agents/site-core` → `node_modules/site-core/agents/`; [`config/gitignore.host.example`](config/gitignore.host.example) — соответствующая строка. **Хост:** `AGENTS.md` коммитится (роутер на `agents/site-core/` + host-only правила в `agents/` хоста), host-only правила — также в `.qoder/rules/*.md` (после публикации новой версии core).

### Added

- [`agents/workflow.md`](agents/workflow.md): раздел «Serena (MCP)» — навигация и правки через serena-инструменты IDE.
- Заголовки в файлах [`agents/`](agents/) выровнены: один h1 на файл (название), прежние разделы — h2, вложенные — h3/h4 (линтер markdown не ругается на несколько h1).
- [`agents/workflow.md`](agents/workflow.md) и [`config/gitignore.host.example`](config/gitignore.host.example): подход к `tmp/` зафиксирован явно — каталог в `.gitignore` каждого репозитория, в git только `tmp/README.md`; для хостов — строки `*tmp*` и `tmp` эталона.
- [`agents/workflow.md`](agents/workflow.md): раздел «Прод хоста (nginx)» — `/sw.js` отдаётся без кеша (`location = /sw.js` + `expires -1`, а не `add_header`, который глушит заголовки безопасности уровня `server`), root служебных страниц и `error_page`, задержка SSR-правок из-за `expires` на HTML. **Хост:** `tools/prod/*.conf` — свой, сверять `curl -I https://<host>/sw.js` (без `max-age`).

## [1.9.1] - 2026-12-18

### Fixed

- [`server/lib/dev-middleware.d.ts`](server/lib/dev-middleware.d.ts): добавлены объявления типов — без них прямой импорт `createDevMiddleware` из хоста не проходил type-check (TS7016): модуль жил только внутри core и ни разу не пересекал границу `node_modules`, где TypeScript доверяет только colocated `.d.ts`.

## [1.9.0] - 2026-12-18

### Added

- [`server/lib/route-dispatcher.js`](server/lib/route-dispatcher.js): именованные path-параметры — `resolveRoute(pathname, routes)` матчит pathname по ключам маршрутов (включая `:slug` и любые другие), извлекает параметры и передаёт их в обработчик; прежний `resolveRouteKey` (числовой `:id`) сохранён как fallback; `RouteParams` получил индексную сигнатуру `[paramName: string]: unknown` под именованные параметры.
- [`common/templates/page.js`](common/templates/page.js): `documentTitle` в `LayoutData` — хост может передать готовый `<title>`/`og:title` (например, «произведение | сборник | проект») вместо автосборки из `[title, heading]`; `documentTitleSuffix` применяется и поверх override.
- [`client/css/blocks/cookie-consent.core.css`](client/css/blocks/cookie-consent.core.css): печать-скрытие `.cookie-consent` — баннер согласия не попадает в печать (правило блока — в файле блока).

## [1.8.0] - 2026-12-18

### Added

- [`common/templates/page.js`](common/templates/page.js): опция `documentTitleSuffix` у `createRenderPage` — суффикс `<title>`/`og:title` (например, «(режим рукописи)» на рукописных хостах).
- [`common/lib/service-worker-script.js`](common/lib/service-worker-script.js): источник `/sw.js` хоста — cache-first для статики, stale-while-revalidate для HTML; записывается на статической сборке; регистрация — [`client/lib/init-site-client.js`](client/lib/init-site-client.js) (только `https:`).
- [`common/lib/cookie-consent/script.js`](common/lib/cookie-consent/script.js): reveal-скрипт cookie-consent вынесен во внешний `/cookie-consent.js` (записывается на сборке) — `script-src 'self'` работает без `'unsafe-inline'`; имя cookie передаётся data-атрибутом баннера.
- [`client/css/common/global.core.css`](client/css/common/global.core.css): общий глобал-файл — хелпер `._visually-hidden` и печать URL у `a[href]`; линкуется в хосты через `linkHostCoreCss` (`src/client/css/common/global.core.css`).

## [1.7.13] - 2026-08-11

### Fixed

- Colocated [`server/lib/create-host-app.d.ts`](server/lib/create-host-app.d.ts) — type-check хостов с импортом `createHostApp` больше не падает с TS7016.

## [1.7.12] - 2026-08-11

### Changed

- [`deploy-static-releases.yml`](.github/workflows/deploy-static-releases.yml): `npm ci --omit=dev` на VPS только при наличии `package-lock.json` в релизе (чистая nginx-статика без `package*.json` в artifact больше не падает).
- [`config/ci.host.example.yml`](config/ci.host.example.yml): основной шаблон — nginx-only; вариант с `package*.json` — для Node runtime на сервере.

## [1.7.11] - 2026-08-11

### Fixed

- `site-core-build` зависал после генерации статики — eager `mysql.createPool` при импорте [`db.js`](server/lib/db.js) через [`load-create-app.js`](tools/lib/load-create-app.js); pool создаётся лениво в `processDb`, `closeDbPool` идемпотентен; default `closeApp` всегда вызывает `closeDbPool` ([`load-create-app.js`](tools/lib/load-create-app.js), [`create-host-app.js`](server/lib/create-host-app.js)).

### Removed

- `hasDb` из [`site-config.js`](common/lib/site-config.js) / `SiteConfig` — pool и `closeDbPool` больше не зависят от флага; MySQL-хост убирает `hasDb: true` из `configure-site.js` при обновлении.

## [1.7.10] - 2026-08-09

### Changed

- Обновление зависимостей для улучшения совместимости и безопасности.

## [1.7.9] - 2026-07-22

### Fixed

- Dev picture proxy: [`static-mime-types.js`](common/lib/static-mime-types.js) — `.avif` в `staticExtensions`; `<picture><source type="image/avif">` снова отдаётся из `pictures/` в dev.
- Cookie-баннер: ссылка на политику (`.cookie-consent__link`) с `text-decoration: underline` — не наследует сброс подчёркивания у хоста.
- Cookie-баннер: резерв места через `[data-layout]::after` + `--cookie-consent-reserve-height` (высота баннера; [`cookie-consent/reserve.js`](client/lib/cookie-consent/reserve.js), `ResizeObserver` + `resize` + inline reveal) — без `padding-bottom` на layout, чтобы не сжимать `clientHeight` при `border-box`; restore scroll при hide/resize у дна.
- Metrika: upgrade/downgrade full/basic через runtime `clickmap`/`webvisor` без `destruct`, где счётчик уже инициализирован ([`init-yandex-metrika.js`](client/lib/init-yandex-metrika.js)).

## [1.7.8] - 2026-07-22

### Fixed

- Dev JS: [`asset-version.js`](common/lib/asset-version.js) больше не импортирует `package.json` в браузере — версия site-core в [`common/generated/site-core-version.js`](common/generated/site-core-version.js) ([`generate-site-core-version.js`](tools/lib/generate-site-core-version.js), [`postinstall.js`](tools/lib/postinstall.js)).

## [1.7.7] - 2026-07-22

### Fixed

- [`dev-server.js`](tools/lib/dev-server.js): не перезаписывает middleware из [`createHostApp`](server/lib/create-host-app.js) — picture proxy (`isPictureProxy`) снова работает в dev.
- [`dev-middleware.js`](server/lib/dev-middleware.js): `/core/client/components/…` не ошибочно мапится в `./app` (regex для `/common` и `/components`).

### Changed

- [`configure-site.host.example.js`](config/configure-site.host.example.js): импорты через `#core/…` — совместимо с importmap в браузере.

## [1.7.6] - 2026-07-22

### Fixed

- Бесконечный перезапуск `site-core-dev` на Windows: [`isValidLink`](tools/lib/link-dev-config.js) учитывает hard link и copy-fallback; [`generate-host-fonts.js`](tools/lib/generate-host-fonts.js) не перезаписывает файлы без изменений; [`ensureHostRuntimeDeps`](tools/lib/postinstall.js) вызывается из [`dev.js`](tools/dev.js) до nodemon, а не из [`load-create-app.js`](tools/lib/load-create-app.js) на каждый restart; [`nodemon.host.json`](config/nodemon.host.json) игнорирует generated CSS.

## [1.7.5] - 2026-07-22

### Fixed

- [`check-const-order.js`](tools/lib/check-const-order.js): multiline `const` с шаблонными литералами не ломали UPPER_SNAKE-блок; добавлена проверка «константы модуля перед functions».

## [1.7.4] - 2026-07-22

### Fixed

- `site-core-build` зависал после генерации статики на хостах с `hasDb: true` — build не вызывал `closeDbPool` ([`build-static-pages.js`](tools/lib/build-static-pages.js), [`load-create-app.js`](tools/lib/load-create-app.js)).
- `test/tools/build.spec.js` зависал после прохождения тестов: импорт [`build.js`](tools/lib/build.js) подтягивал MySQL pool из [`db.js`](server/lib/db.js); проверка вынесена в [`host-has-bundle-build.js`](tools/lib/host-has-bundle-build.js).

### Changed

- `site-core-build` — маркеры этапов PostCSS и загрузки приложения ([`build.js`](tools/lib/build.js)); PostCSS oxide skin в [`build-vendors.js`](tools/lib/build-vendors.js).
- [`privacy-route-tests.js`](test-helpers/privacy-route-tests.js): явная проверка `page.heading` с понятным сообщением об ошибке.
- `lint-static-check` — [`check-type-order.js`](tools/check-type-order.js): алфавитный порядок `/// <reference path`, top-level объявлений и полей в `types/**/*.d.ts` / `src/types/**/*.d.ts`; [`check-const-order.js`](tools/check-const-order.js) — UPPER_SNAKE-блоки top-level `const` и `declare const` в colocated `.d.ts`; общая сортировка идентификаторов — [`compare-identifiers.js`](tools/lib/compare-identifiers.js) (UTF-16, как Sort Lines в IDE).

## [1.7.3] - 2026-07-22

### Added

- `prebuildPublicPages` в [`site-config.js`](common/lib/site-config.js): при `false` — `staticPages` / `buildPages` только из `SERVICE_PAGES` ∩ `routes`; при `true` — прежняя схема (`publicPages` из routes + `/sitemap.xml` в build).

## [1.7.2] - 2026-07-22

### Added

- [`create-host-app.js`](server/lib/create-host-app.js) — фабрика `createApp` / `closeApp` для MySQL-хостов: JWT, pages cache, picture-proxy, `closeDbPool` при `hasDb`.
- [`picture-proxy.js`](server/lib/picture-proxy.js) — dev fallback картинок с production (`/pictures/*`).
- [`config/app.host.example.js`](config/app.host.example.js) — эталон тонкого `app/server/lib/app.js`.
- `adminPathnamePrefix` в [`page-assets.js`](common/templates/page-assets.js), [`client-entry-script.js`](common/templates/client-entry-script.js), [`page.js`](common/templates/page.js).

### Changed

- [`deploy-static-releases.yml`](.github/workflows/deploy-static-releases.yml): `npm ci --omit=dev`, optional `systemctl restart` через secret `APP_NAME`, rollback, `.deploying`.
- [`page-assets.js`](common/templates/page-assets.js): dev подключает client entry через `renderClientEntryScript`.
- [`config/ci.host.example.yml`](config/ci.host.example.yml): artifact с `package.json` / полным `app/`.

## [1.7.1] - 2026-07-21

### Added

- [`auth.js`](server/lib/auth.js): re-export `comparePasswordHash` из `bcrypt-ts` для проверки пароля в admin POST.

## [1.7.0] - 2026-07-21

### Added

- HTTP: [`pages-cache.js`](server/lib/pages-cache.js), [`auth.js`](server/lib/auth.js); расширения [`route-dispatcher.js`](server/lib/route-dispatcher.js) — admin routeKey, JWT (`isJwtAuth`), pages cache (`hasPagesCache`), redirect.
- SSR: [`page.js`](common/templates/page.js) — `resolveRenderLayout`, `shouldRenderCookieConsent`.
- Common: [`capitalize.js`](common/lib/capitalize.js), [`highlight.js`](common/lib/highlight.js), [`cookie-consent/excluded-path.js`](common/lib/cookie-consent/excluded-path.js); form templates [`select.js`](common/templates/select.js), [`textarea.js`](common/templates/textarea.js), [`form-errors.js`](common/templates/form-errors.js).
- Client: debounce, render-from-template, css, modal, password-input, select-menu, submitter, file-picker, [`async-fragment-nav.js`](client/components/async-fragment-nav.js), [`editor.js`](client/components/editor.js) (`createEditorInit`).
- CSS: [`editor.core.css`](client/css/blocks/editor.core.css); oxide skin для TinyMCE.
- Tier 2: [`yandex-disk.js`](server/lib/yandex-disk.js), [`db-dump.js`](server/lib/db-dump.js), [`process-image.js`](server/lib/process-image.js) + helpers; CLI `site-core-dump`, `site-core-images`, `site-core-build-vendors`; [`rolldown-minify-html-plugin.js`](config/rolldown-minify-html-plugin.js).
- Types: `yandexDiskAppName`, `editorContentCssDev/Prod`, `ImageVariant`, admin/cookie-skip options.
- Tests для всех новых модулей (см. `test/`).

### Changed

- [`site-config.js`](common/lib/site-config.js): поля `yandexDiskAppName`, `editorContentCssDev`, `editorContentCssProd`.
- [`yandex-metrika-guard.js`](common/lib/yandex-metrika-guard.js): только Metrika guard; path helpers — [`cookie-consent/excluded-path.js`](common/lib/cookie-consent/excluded-path.js).
- Admin layout — host-only; `resolveRenderLayout` + хостовый `renderLayoutAdmin` (см. [migration.md](docs/migration.md)).
- [`host-runtime-css.js`](common/constants/host-runtime-css.js): symlinks editor/cookie-consent CSS в postinstall.
- [`config/biome.core.json`](config/biome.core.json): assist `useSortedProperties` (recess-order; `**/vendors/**` исключены).
- [docs/migration.md](docs/migration.md): секции Admin + MySQL host, Editor + vendors, Metrika + cookie consent.

## [1.6.1] - 2026-07-21

### Changed

- [`config/biome.core.json`](config/biome.core.json): Biome 2.5.5.
- [`.github/workflows/ci.yml`](.github/workflows/ci.yml), [`.github/workflows/host-ci.yml`](.github/workflows/host-ci.yml): `actions/setup-node@v7`.
- Обновление registry-зависимостей (TypeScript 7.0.2, happy-dom 20.11.0, rolldown 1.2.0, `@dotenvx/dotenvx` 2.15.1, bcrypt-ts 9.0.1, mysql2 3.23.1, tinymce 8.8.0 и др.) — `npm run upgrade` в site-core или consumer.

### Fixed

- Flaky-тест отложенного init Metrika в [`test/client/init-yandex-metrika.spec.js`](test/client/init-yandex-metrika.spec.js) (гонка на границе 2999/3000 ms между Node и happy-dom таймерами).

## [1.6.0] - 2026-07-06

### Added

- [`init-yandex-metrika.js`](client/lib/init-yandex-metrika.js): `upgradeMetrikaToFull`, `downgradeMetrikaToBasic`, константы `YANDEX_METRIKA_MODE_BASIC` / `YANDEX_METRIKA_MODE_FULL`; типы `YandexMetrikaMode`, `YandexMetrikaReloadOptions` ([`types/metrika.d.ts`](types/metrika.d.ts)).

### Changed

- Yandex Metrika: **гибридная** схема вместо strict opt-in — basic (pageview, trackLinks, accurateTrackBounce) через ~3 с после загрузки; full (clickmap, webvisor) после «Принять»; downgrade после «Отклонить»; reopen «Настройки cookie» не меняет режим до нового клика ([`init-yandex-metrika.js`](client/lib/init-yandex-metrika.js), [`cookie-consent/init.js`](client/lib/cookie-consent/init.js)).
- [`initYandexMetrika`](client/lib/init-yandex-metrika.js): init по `mode` (`basic` | `full`); переключение — `ym(id, 'destruct')` + reinit; публичные флаги `clickmap` / `webvisor` / … в options убраны (пресеты в `resolveMetrikaInitOptions`).
- [README.md](README.md), [docs/architecture.md](docs/architecture.md) — гибридная Metrika.
- [`privacy-route-tests.js`](test-helpers/privacy-route-tests.js): `hasCookieConsent` — базовый/расширенный сбор вместо «только после согласия».
- **Хост:** обновить §7 в `app/server/routes/privacy.js` (убрать «Метрика только после согласия»; базовый сбор с задержкой; расширенный — после «Принять»), `privacyRevisionDate` в `configure-site.js`, `patterns` в `test/routes/privacy.spec.js`.

### Fixed

- Потеря визитов при strict opt-in: Metrika не ждала «Принять» для первого hit (SEO, быстрые отказы, визиты без взаимодействия с баннером).

## [1.5.4] - 2026-07-05

### Changed

- Cookie-баннер: убрано дублирование consent в `localStorage` — только first-party cookie ([`cookie-consent/storage.js`](client/lib/cookie-consent/storage.js), inline `hasSiteCoreConsentCookie`).

## [1.5.3] - 2026-07-05

### Changed

- [`tools/lib/check-function-order.js`](tools/lib/check-function-order.js): colocated `.d.ts` — порядок `declare function` должен совпадать с `export { … }` в `.js` (если набор имён тот же), иначе по алфавиту.

### Fixed

- Cookie-баннер на repeat-visit: reveal-скрипт явно скрывает баннер при consent (`hideBanner`), проверяет `localStorage`; [`initSiteClient`](client/lib/init-site-client.js) откладывает `initCookieConsent` до `DOMContentLoaded`, если баннер ещё не в DOM; [`parseConsentCookie`](common/lib/cookie-consent/parse.js) нормализует quoted value; [`writeConsent`](client/lib/cookie-consent/storage.js) дублирует consent в `localStorage`; [`initCookieConsent`](client/lib/cookie-consent/init.js) — `pageshow` при bfcache.

## [1.5.2] - 2026-07-05

### Fixed

- Cookie-баннер на repeat-visit (static hosts, inline bundle): [`renderCookieConsent`](common/templates/cookie-consent.js) — баннер перед reveal-`<script>`, проверка consent через [`hasConsentCookie`](common/lib/cookie-consent/parse.js) / inline `hasSiteCoreConsentCookie` (robust `split(';')`, не `split('; ')`).

## [1.5.1] - 2026-07-05

### Fixed

- [`host-ci.yml`](.github/workflows/host-ci.yml): curl перед `npm ci` скачивает дерево скриптов (`tools/lib/…`, `common/lib/…`), а не один entry point — после выноса логики в `tools/lib/` CI не падал с `ERR_MODULE_NOT_FOUND` на импорте скрипта.

## [1.5.0] - 2026-07-05

### Added

- [`tools/lib/build.js`](tools/lib/build.js) (`site-core-build`): единая сборка хоста — `ensureHostRuntimeDeps`, при наличии `rolldown.config.js` rolldown + postcss (`src/client/css/*.css` → `public/bundles`), затем static pages. Кастомные параметры CLI не нужны: efiand.ru и raskatov.efiand.ru — external bundles; well.efiand.ru — inline CSS/JS при static pages (rolldown через [`inline-bundle.js`](server/lib/inline-bundle.js), без `rolldown.config.js`).

### Changed

- `tools/`: bin и npm-скрипты — тонкие entry points в корне; переиспользуемая логика — [`tools/lib/`](tools/lib/). Пути bin (`site-core-postinstall`, `pre-npm-ci-restore-lockfile` в CI) без изменений.
- Runtime CSS хоста: `*.generated.css` и `*.core.css` — константы путей в [`common/constants/host-runtime-css.js`](common/constants/host-runtime-css.js): генерация `fonts.generated.css` из `public/fonts` и symlink `cookie-consent.core.css` на core. **Хост:** обновить `@import` в `main.css` (`blocks/cookie-consent.core.css`, `common/fonts.generated.css`), `.gitignore` (`**/*.core.css`, `**/*.generated.css`), удалить legacy `cookie-consent.css` / `fonts.css` / `common/generated/fonts.css` вручную; `npm run postinstall`.
- Парсинг шрифтов и git pin site-core вынесены в [`common/lib/parse-font-filename.js`](common/lib/parse-font-filename.js), [`common/lib/parse-site-core-git-pin.js`](common/lib/parse-site-core-git-pin.js).

## [1.4.12] - 2026-07-05

### Fixed

- Восстановление rolldown wasm-поддерева: дописывает nested `@emnapi/*` под `@rolldown/binding-wasm32-wasi` по exact pin из lockfile — после `npm run upgrade` на Windows top-level `@emnapi/*` больше не остаётся единственной записью, и `npm ci` не падает с `Missing: @emnapi/core@1.11.1`.

## [1.4.11] - 2026-07-05

### Changed

- [`tools/upgrade.js`](tools/upgrade.js) (`site-core-upgrade`): после bump registry deps синхронизирует `$schema` в [`config/biome.core.json`](config/biome.core.json) с установленной версией `@biomejs/biome` (только в репозитории site-core).

### Fixed

- [`tools/postinstall.js`](tools/postinstall.js) (`ensureHostRuntimeDeps`): symlink `cookie-consent.css` и `common/generated/fonts.js` вынесены в отдельную функцию; вызывается из [`load-create-app.js`](tools/lib/load-create-app.js) перед import app — `site-core-dev` и `site-core-build-static-pages` не зависят от lifecycle postinstall хоста (CI на чистом checkout).
- [`tools/ensure-generated-fonts.js`](tools/ensure-generated-fonts.js): делегирует в `ensureHostRuntimeDeps` (полный `generateHostFonts`, не только пустой реестр).

## [1.4.10] - 2026-07-05

### Fixed

- [`.github/workflows/deploy-github-pages.yml`](.github/workflows/deploy-github-pages.yml): убран workflow-level `permissions: contents: read` — checkout не используется, artifact из того же run; caller с `pages: write` + `id-token: write` больше не падает на валидации.

## [1.4.9] - 2026-07-03

### Fixed

- [`tools/upgrade.js`](tools/upgrade.js) (`site-core-upgrade`): после вложенных `npm install` явно вызывает [`runHostPostinstall`](tools/postinstall.js) — symlinks dev-конфига, `common/generated/fonts.js` и pre-commit hooks восстанавливаются без ручного `npm run postinstall`.

## [1.4.8] - 2026-07-03

### Added

- [`cookieConsent.privacyHref`](types/cookie-consent.d.ts) — кастомный href ссылки на политику в cookie-баннере (по умолчанию `/privacy`); [`renderCookieConsent`](common/templates/cookie-consent.js).

## [1.4.7] - 2026-07-02

### Fixed

- [`tools/lib/resolve-bin.js`](tools/lib/resolve-bin.js), [`tools/lib/upgrade-site-core-pin.js`](tools/lib/upgrade-site-core-pin.js): `npm`/`npx` через `npm-cli.js`/`npx-cli.js` и `process.execPath` — без `shell: true` на Windows (libuv `UV_HANDLE_CLOSING` в Node 23+/24 при `spawnSync('npm', …, { shell: true })` после `fetch`).

## [1.4.6] - 2026-07-02

### Fixed

- [`.github/workflows/host-ci.yml`](.github/workflows/host-ci.yml): перед `npm ci` — шаг дописывает top-level `@emnapi/*` в lockfile хоста (на Linux `npm ci` идёт до postinstall; без записей CI падал с `Missing: @emnapi/core` / `@emnapi/runtime`).
- [`tools/lib/upgrade-site-core-pin.js`](tools/lib/upgrade-site-core-pin.js): напоминание закоммитить `package-lock.json` после `npm run upgrade`.

## [1.4.5] - 2026-07-02

### Fixed

- [`tools/lib/upgrade-site-core-pin.js`](tools/lib/upgrade-site-core-pin.js): `reinstallSiteCore` — `spawnSync('npm', …)` с `shell: true` на Windows (без shell — `ENOENT` / `EINVAL`, переустановка site-core не выполнялась).

## [1.4.4] - 2026-07-02

### Fixed

- [`tools/lib/upgrade-site-core-pin.js`](tools/lib/upgrade-site-core-pin.js): при `npm run upgrade` в consumer явная переустановка `site-core@<pin>` — транзитивные зависимости (Biome и др.) обновляются в lockfile даже если git-тег уже актуален; вместо общего `npm install`.
- [`.github/workflows/ci.yml`](.github/workflows/ci.yml), [`.github/workflows/deploy-github-pages.yml`](.github/workflows/deploy-github-pages.yml): `concurrency` на job deploy (`pages-deploy`, `cancel-in-progress: true`) — без гонки `deploy-pages` при нескольких push подряд.

## [1.4.3] - 2026-07-02

### Changed

- Обновление зависимостей: `@biomejs/biome` 2.5.2, `@dotenvx/dotenvx` 2.0.0, `rolldown` 1.1.4, `sharp` 0.35.3, `tinymce` 8.7.0 и др.
- [`config/biome.core.json`](config/biome.core.json): `$schema` Biome 2.5.2; тонкий [`biome.json`](biome.json) — без дублирующего `$schema` (достаточно `extends`).

## [1.4.2] - 2026-06-25

### Added

- [`cookieConsent.excludePathnamePrefixes`](types/cookie-consent.d.ts) — исключение cookie-баннера и «Настройки cookie» для префиксов URL (например `/manuscript` при dispatch с обрезанным `pathname`).
- [`requestPathname`](types/metrika.d.ts) в guard и шаблонах — учёт канонического URL (`ogPathname`) вместе с `pathname` маршрута.
- [`isExcludedCookieConsentPath`](common/lib/cookie-consent/excluded-path.js) — общая проверка для SSR и клиента; на excluded-путях Metrika всё ещё загружается при уже данном согласии.

### Changed

- [`common/templates/page.js`](common/templates/page.js) (`renderBody`): `renderCookieConsent({ pathname, requestPathname: ogPathname })`.
- [`initCookieConsent`](client/lib/cookie-consent/init.js): early return на excluded-путях без UI баннера/настроек.

## [1.4.1] - 2026-06-25

### Fixed

- [`common/templates/cookie-consent-settings-control.d.ts`](common/templates/cookie-consent-settings-control.d.ts) — декларация для `renderCookieConsentSettingsControl` (type-check хоста).

## [1.4.0] - 2026-06-25

### Added

- Cookie-баннер и gated Yandex Metrika: [`renderCookieConsent`](common/templates/cookie-consent.js), [`renderCookieConsentSettingsControl`](common/templates/cookie-consent-settings-control.js), [`initCookieConsent`](client/lib/cookie-consent/init.js), [`initSiteClient`](client/lib/init-site-client.js), [`cookie-consent/storage.js`](client/lib/cookie-consent/storage.js), [`client/css/blocks/cookie-consent.core.css`](client/css/blocks/cookie-consent.core.css).
- [`common/constants/cookie-consent.js`](common/constants/cookie-consent.js), [`cookie-consent/texts.js`](common/lib/cookie-consent/texts.js) (`getCookieConsentTexts`), [`cookie-consent/storage-config.js`](common/lib/cookie-consent/storage-config.js) (`getCookieConsentStorageConfig`).
- [`getSiteConfig`](common/lib/site-config.js) / [`setSiteConfig`](common/lib/site-config.js): `cookieConsent` — имя cookie, `domain`, `maxAgeSeconds`, `showDelayMs` / `showDelayMsByPathname` / `showDelayMsReducedMotionByPathname`, тексты баннера (`types/cookie-consent.d.ts`); [`resolveCookieConsentShowDelay`](common/lib/cookie-consent/show-delay.js).
- Отложенный показ баннера: inline-скрипт в [`renderCookieConsent`](common/templates/cookie-consent.js) (`data-cookie-consent-show-delay`, учёт `prefers-reduced-motion`); [`types/global.d.ts`](types/global.d.ts) — `window.__siteCoreCookieConsentRevealTimeout`.
- [`tools/lib/link-dev-config.js`](tools/lib/link-dev-config.js) (`linkHostCoreCss`); [`tools/postinstall.js`](tools/postinstall.js) — symlink `cookie-consent.css` на хосте.
- `registerPrivacyRouteTests`: опция `hasCookieConsent`.

### Changed

- [`common/templates/page.js`](common/templates/page.js) (`renderBody`): `renderCookieConsent` вместо SSR Metrika.
- Preview (`site-core-dev --preview`): [`tools/dev.js`](tools/dev.js) выставляет `PREVIEW=true` и снимает `DEV`; [`setSiteConfig`](common/lib/site-config.js) — `isDev` false при `PREVIEW` (даже если `DEV` в окружении), порт из `PORT`, `yandexMetrikaId` не обнуляется — баннер и gated Metrika как в prod.
- [README.md](README.md), [docs/architecture.md](docs/architecture.md) — cookie-баннер и gated Metrika.
- [`config/configure-site.host.example.js`](config/configure-site.host.example.js) — `initSiteClient()`; [`config/gitignore.host.example`](config/gitignore.host.example) — gitignore symlink `cookie-consent.core.css`.
- Хост: `initSiteClient()` в `configure-site.js` после `setSiteConfig`; `main.js` — только `import '#common/configure-site.js'`; `@import` `blocks/cookie-consent.core.css` в `main.css`; кнопка «Настройки cookie» — SSR с `data-cookie-consent-settings` (или [`renderCookieConsentSettingsControl`](common/templates/cookie-consent-settings-control.js)); обновить §4/§7 политики (`hasCookieConsent: true` в тестах).

### Removed

- `renderYandexMetrika` — SSR noscript Metrika; аналитика только client-side после согласия.

## [1.3.0] - 2026-06-24

### Added

- [`common/templates/client-entry-script.js`](common/templates/client-entry-script.js) (`renderClientEntryScript`) — prod `<script type="module" src="…/main.js">`; dev — `/client/entries/main.js`; без `/__*`.
- [`tools/post-build.js`](tools/post-build.js) (`runPostBuild`), `npm run build` — сборка `dist/` для GitHub Pages (Jekyll: README, CHANGELOG, `docs/`).
- [`docs/migration.md`](docs/migration.md), [`docs/architecture.md`](docs/architecture.md) — миграция consumer-проекта и обзор архитектуры.
- [`.github/workflows/ci.yml`](.github/workflows/ci.yml): job `deploy-docs` — публикация документации на GitHub Pages после push в `main` (opt-out: `[no-deploy]`, `[WIP]`).

### Changed

- [`common/lib/site-config.js`](common/lib/site-config.js) (`setSiteConfig`): в dev обнуляет `yandexMetrikaId` — Metrika и guard'ы опираются на `0`, без отдельных `isDev`-проверок.
- [`common/templates/page-assets.js`](common/templates/page-assets.js) (`renderPageAssets`): client entry через `renderClientEntryScript` вместо `renderYandexMetrikaScript`.
- [`common/templates/render-inline-page-assets.js`](common/templates/render-inline-page-assets.js) (`createRenderInlinePageAssets`): без inline Metrika в `<head>`; init — только client [`initYandexMetrika`](client/lib/init-yandex-metrika.js) в `src/client/entries/main.js`.
- [README.md](README.md): badges CI/docs, секция «Документация», ссылка на [GitHub Pages](https://efiand.github.io/site-core); раздел Yandex Metrika — `renderClientEntryScript`, единый entry `main.js` с `initYandexMetrika`.
- [`.github/workflows/ci.yml`](.github/workflows/ci.yml), [`.github/workflows/host-ci.yml`](.github/workflows/host-ci.yml): `actions/checkout@v7`.

### Removed

- `buildYandexMetrikaScriptUrl` — вместо него `renderClientEntryScript`.
- `renderYandexMetrikaScript` — вместо него `renderClientEntryScript`.
- `renderYandexMetrikaInline`, `renderYandexMetrikaInlineHead`, `renderYandexMetrikaInlineScript`.
- [`common/templates/render-inline-page-assets.js`](common/templates/render-inline-page-assets.js): опция `includeInlineMetrika`.
- Хост: убрать отдельный `src/client/entries/metrika.js` и импорты `renderYandexMetrikaScript` / `buildYandexMetrikaScriptUrl` / `renderYandexMetrikaInline*`; client init Metrika — в `main.js` (`configure-site` + `initYandexMetrika`).

## [1.2.2] - 2026-06-15

### Fixed

- `restoreRolldownWasmLockfile`: при установке site-core из git в `node_modules` читает `package-lock.json` хоста (`INIT_CWD`), а не несуществующий lock внутри пакета.

## [1.2.1] - 2026-06-15

### Changed

- [`tools/lib/generate-host-fonts.js`](tools/lib/generate-host-fonts.js) (`generateHostFonts`): без `public/fonts` или без `.woff2` в каталоге — не создаёт `fonts.css` и не создаёт пустой `public/fonts`; удаляет устаревший `fonts.css`, если был.
- [`tools/check-function-order.js`](tools/check-function-order.js): явнее оформлены сообщения об ошибках (❌, позиция первого расхождения).

## [1.2.0] - 2026-06-15

### Added

- [`common/lib/shuffle-array.js`](common/lib/shuffle-array.js) (`shuffleArray`) — Fisher–Yates.
- [`server/lib/inline-bundle.js`](server/lib/inline-bundle.js) (`getCss` / `getJs`) — inline SSR-бандлинг (PostCSS + Rolldown).
- [`common/templates/render-inline-page-assets.js`](common/templates/render-inline-page-assets.js) (`createRenderInlinePageAssets`) — prod: inline `<style>` / `<script type="module">`; dev: `renderPageAssets`.
- [`common/templates/page.js`](common/templates/page.js) (`createRenderPage({ renderPageAssetsFn })`) — кастомная подстановка ассетов вместо `renderPageAssets`.
- [`tools/lib/vendor-resolver.js`](tools/lib/vendor-resolver.js) (`register-vendors`): entry для `rolldown` → `dist/index.mjs`.
- [`.github/workflows/deploy-github-pages.yml`](.github/workflows/deploy-github-pages.yml) — reusable workflow для GitHub Pages (`configure-pages`, опц. `jekyll-build-pages`, `upload-pages-artifact`, `deploy-pages`) вместо peaceiris и ветки `gh-pages`.

### Changed

- [`config/ci.host.example.yml`](config/ci.host.example.yml), [README.md](README.md): GitHub Pages — официальные actions; в Settings репозитория **Source: GitHub Actions**.

## [1.1.8] - 2026-06-14

### Added

- [`common/lib/static-mime-types.js`](common/lib/static-mime-types.js) (`STATIC_MIME_TYPES`): `.webp` → `image/webp` (отдача статики в dev/preview).

### Changed

- Эталон git pin хоста — `github:<org>/site-core#X.Y.Z` в [README.md](README.md) и [`config/package.host.example.json`](config/package.host.example.json); `git+https://…#X.Y.Z` по-прежнему поддерживается [`tools/upgrade.js`](tools/upgrade.js) (`site-core-upgrade`).

## [1.1.7] - 2026-06-14

### Added

- [`common/lib/html-prefix.js`](common/lib/html-prefix.js) (`buildHtmlPrefix`, `DEFAULT_HTML_PREFIX`, `OGP_PREFIX_*`) — сборка атрибута `prefix` для Open Graph.
- [`common/templates/sitemap-xml.js`](common/templates/sitemap-xml.js) (`createSitemapXmlRoute(pages?)`) — роут `/sitemap.xml`; `pages` как у `renderSitemap` или `() => …` для выборки на запрос.
- [`server/lib/route-dispatcher.js`](server/lib/route-dispatcher.js) (`createStandardRouteDispatcher({ resolveRequest })`) — контекст запроса (`pathname`, `context`) для зеркал и прочих префиксов.
- [`common/lib/site-config.js`](common/lib/site-config.js) (`getSiteConfig` / `setSiteConfig`): опциональные поля `author`, `privacyRevisionDate`, `pubDate` для авторских article-сайтов и даты редакции политики.
- [`common/templates/page.js`](common/templates/page.js) (`createRenderPage`): при непустом `author` — `<meta name="author">`; для `ogType: "article"` — `article:author`, `article:published_time` из `LayoutData.publishedTime` (хост), article `prefix`.
- [`common/templates/article-work-schema.js`](common/templates/article-work-schema.js) (`renderArticleHead`) — JSON-LD home/work при `LayoutData.articleWork` / `articleSeries` (`dateCreated` / `datePublished`), `article:publisher`, `copyright`.
- [`common/lib/resolve-source-published-time.js`](common/lib/resolve-source-published-time.js) (`resolveSourcePublishedTime`) — утилита хоста: dev → `fallback`, prod → mtime файла (sitemap и `publishedTime` на усмотрение хоста).
- [`common/lib/normalize-datetime.js`](common/lib/normalize-datetime.js) (`normalizeDatetime`) — общий формат `SiteDatetimeInput` (`YYYY-MM-DD`, ISO с временем, MySQL `YYYY-MM-DD HH:mm:ss`) для `renderTimeTag` и sitemap `lastmod` у `/privacy`.
- [`common/templates/time.js`](common/templates/time.js) (`renderTimeTag`) — `<time>` с `datetime` из `date` (`SiteDatetimeInput`) и текстом из `text` или `DD.MM.YYYY`.
- [`test-helpers/privacy-route-tests.js`](test-helpers/privacy-route-tests.js) (`registerPrivacyRouteTests`, `assertPrivacyPolicyPage`) — базовые проверки роута `/privacy` для хостов.
- [`common/templates/sitemap-xml.js`](common/templates/sitemap-xml.js) (`renderSitemap`, `renderSitemapUrl`) — сборка XML sitemap из `SitemapPage[]`.
- [`server/lib/route-dispatcher.js`](server/lib/route-dispatcher.js) (`resolvePathnamePrefix`) — снятие path-префикса (`/manuscript` → `/`, `/manuscript/mad/1` → `/mad/1`).
- [`test-helpers/integration-fixture.js`](test-helpers/integration-fixture.js) (`useIntegrationFixture`, `getIntegrationBuildPages`, `registerMarkupValidationTests`) — shared HTTP-fixture и блок «Разметка» для integration-тестов хостов.
- [`test-helpers/og-markup.js`](test-helpers/og-markup.js) (`validateOgMarkup` / `lintOgMarkup`) — программная проверка Open Graph (без внешних OG-пакетов); `ARTICLE_OGP_PREFIX`; хелперы `assertSingleOgType`, `assertHtmlPrefixIncludes`, `getHtmlPrefixAttribute`, `getOgTypeValues`.

### Changed

- [`config/biome.core.json`](config/biome.core.json): `noSvgWithoutTitle` off для `src/client/icons/**` (CSS-иконки хостов).
- [`server/lib/hyphenate.js`](server/lib/hyphenate.js) (`hyphenateRu`): fallback на nested `hyphen` при git/file pin site-core; тесты перенесены в core.
- [`common/templates/sitemap-xml.js`](common/templates/sitemap-xml.js) (`renderSitemap`) принимает `Iterable<string>` (пути → `loc`/`lastmod` из `getSiteConfig()`) или `SitemapPage[]`; без аргумента — `publicPages`; для URL, оканчивающихся на `/privacy`, `lastmod` — `privacyRevisionDate` (если хост не передал свой).
- [`common/templates/page.js`](common/templates/page.js) (`renderUrlMeta`): служебные пути `/__/…` без `og:url` и `canonical` (как у Metrika).

## [1.1.6] - 2026-06-14

### Added

- [`common/templates/page.js`](common/templates/page.js) (`createRenderPage`): `title` + `heading` в document title; опции `getPageAssetsOptions`, `getHtmlPrefix`, `getUrlMeta`; поля `LayoutData.ogPathname`, `webAppTitle`.
- [`config/nodemon.host.json`](config/nodemon.host.json): `html` в `ext` для хостов с HTML-данными в `app/server/data/`.

### Fixed

- `LayoutData`: убрано хостовое поле `isManuscript` из core — расширение через `src/types/view.d.ts` хоста.

## [1.1.5] - 2026-06-14

### Fixed

- [`tools/lib/resolve-bin.js`](tools/lib/resolve-bin.js) (`resolvePackageDir`): fallback на `${pkgName}/package.json` для CLI-only пакетов без `main`/`exports` (например `@biomejs/biome`); pre-commit `lint-format` на Windows больше не падает с «Cannot resolve biome without shell».

## [1.1.4] - 2026-06-14

### Fixed

- [`tools/upgrade.js`](tools/upgrade.js) (`site-core-upgrade`): распознаёт git pin в формате `github:owner/repo#tag` — не пытается ставить `site-core@latest` из npm registry.
- [`tools/postinstall.js`](tools/postinstall.js), [`tools/lib/upgrade-site-core-pin.js`](tools/lib/upgrade-site-core-pin.js): `restoreRolldownWasmLockfile` после `npm install` — optional `@emnapi/*` для rolldown wasm не выпадают из lockfile на Windows.

## [1.1.3] - 2026-06-14

### Fixed

- [`tools/upgrade.js`](tools/upgrade.js): `BROWSERSLIST_IGNORE_OLD_DATA` при вызове `update-browserslist-db` — убирает ложное «N months old» при уже актуальной npm-версии `caniuse-lite`.

## [1.1.2] - 2026-06-14

### Fixed

- [`tools/lib/vendor-resolver.js`](tools/lib/vendor-resolver.js), [`tools/lib/install-pre-commit.js`](tools/lib/install-pre-commit.js): резолв toolchain-пакетов и `@fastify/pre-commit` через `resolvePackageDir` — работает и при nested `node_modules/site-core`, и при hoisting зависимостей в корень хоста (git pin).
- [`tools/lib/resolve-bin.js`](tools/lib/resolve-bin.js): `resolvePackageDir` ищет корень пакета через `require.resolve(name)`, без subpath `package.json` (у части deps он не экспортируется).

## [1.1.1] - 2026-06-14

### Added

- [`tools/lib/upgrade-site-core-pin.js`](tools/lib/upgrade-site-core-pin.js) — [`tools/upgrade.js`](tools/upgrade.js) (`site-core-upgrade`) поднимает git pin `site-core` и `uses: …/site-core/.github/workflows/…@tag` до latest GitHub Release.

## [1.1.0] - 2026-06-14

### Changed

- **Breaking (CI):** deploy consumer-проекта **по умолчанию** после успешного CI; opt-out — `[no-deploy]` или `[WIP]` в commit message (вместо opt-in `[deploy]`). Обновите `ci.yml` и README хоста по [`config/ci.host.example.yml`](config/ci.host.example.yml).
- [`config/ci.host.example.yml`](config/ci.host.example.yml): GitHub Pages — deploy через artifact из `host-ci` (`download-artifact` → peaceiris), без повторного `npm ci`/`test`.
- [`config/biome.core.json`](config/biome.core.json): отдельный override для `types/**/*.d.ts` (`noUnusedVariables` и др. off); типы lint-tools — в [`types/tools.d.ts`](types/tools.d.ts), не `@typedef` в `.js`.
- Документация и rules: нейтральные формулировки «consumer-проект» вместо имён конкретных хостов.

### Added

- [`config/github-workflow.schema.json`](config/github-workflow.schema.json) — JSON Schema для `.github/workflows/*.{yml,yaml}`; [`tools/postinstall.js`](tools/postinstall.js) (`site-core-postinstall`) подставляет путь под nested `node_modules/site-core` в `.vscode/settings.json`.
- Рекомендуемое расширение VS Code: `redhat.vscode-yaml`.

### Fixed

- [`test/tools/install-pre-commit.spec.js`](test/tools/install-pre-commit.spec.js): проверка nested `@fastify/pre-commit` через временный каталог, без зависимости от локального пути `efiand.ru`.

## [1.0.2] - 2026-06-14

### Fixed

- [`tools/upgrade.js`](tools/upgrade.js) (`site-core-upgrade`): не вызывает `npm i …@latest` для зависимостей с `git+`, `file:`, `link:`, `workspace:` и другими не-registry specifier'ами (в т.ч. pin `site-core` на хосте).

### Added

- [`test/tools/upgrade.spec.js`](test/tools/upgrade.spec.js) — проверка фильтра registry-зависимостей в [`tools/upgrade.js`](tools/upgrade.js).

## [1.0.1] - 2026-06-14

### Added

- [`tools/check-function-order.js`](tools/check-function-order.js) — проверка алфавитного порядка top-level функций, пустых строк между объявлениями и форматирования JSDoc `@type`.
- [`tools/lib/lint-static-check.js`](tools/lib/lint-static-check.js) — общий шаг `type-check` + `check-function-order` для `site-core-lint` и `npm run lint-static-check`.
- [`test/tools/check-function-order.spec.js`](test/tools/check-function-order.spec.js).
- [`config/htmlvalidate.d.ts`](config/htmlvalidate.d.ts), [`tmp/README.md`](tmp/README.md).

### Changed

- `npm run lint` / `lint-format` в site-core: `lint-static-check` перед Biome.
- Рефакторинг порядка функций и JSDoc в `tools/*`, `server/lib/*`, [`common/templates/page.js`](common/templates/page.js).

### Fixed

- Ложные правки линтера: разрыв шаблонных строк и JSDoc в [`server/lib/db.js`](server/lib/db.js), [`server/lib/dev-middleware.js`](server/lib/dev-middleware.js), [`server/lib/route-dispatcher.js`](server/lib/route-dispatcher.js), [`tools/lib/upgrade-github-actions.js`](tools/lib/upgrade-github-actions.js); лишняя пустая строка в [`tools/lib/generate-host-fonts.js`](tools/lib/generate-host-fonts.js).
- [`tools/lib/install-pre-commit.js`](tools/lib/install-pre-commit.js): порядок модуля (CLI после функций), `@type` вместо `@param`/`@returns`.

## [1.0.0] - 2026-06-13

### Added

- Первый релиз shared-пакета: SSR, dev-server, lint/type-check CLI, postinstall, reusable GitHub Actions, миграционные шаблоны для хостов.
