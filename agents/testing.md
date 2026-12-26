# Тестирование site-core

- Runner: `node --test --test-isolation=process "test/**/*.spec.js"`; перед CI — `npm run lint`.
- Spec-файлы зеркалят слои пакета: `test/lib/` → `common/lib/`, `test/constants/` → `common/constants/`, `test/server/` → `server/lib/`, `test/test-helpers/` → `test-helpers/`. Вложенные папки фичи зеркалятся так же: `common/lib/cookie-consent/parse.js` → `test/lib/cookie-consent/parse.spec.js`.
- Unit-тесты shared-кода — **только в `site-core/test/`**. Integration-тесты хостов остаются в репозиториях хостов.
- Одна и та же проверка не дублируется в хосте: фабрики и шаблоны core (`createSitemapXmlRoute`, `registerMarkupValidationTests`, `registerPrivacyRouteTests`, …) — в `site-core/test/`; хост в `test/routes/` и `test/integration/` — только project-specific (фильтр manuscript, кастомный `pages`, контент страниц).
- Импорты в тестах — через `#core/common/*`, `#core/server/*`, `#core/test-helpers/*`.
- **`describe` / `test`** — на **русском**. Suite зеркалит путь spec: `test/routes/main.spec.js` → `describe('Маршруты/Главная')`, `test/server/page.spec.js` → `describe('Сервер/Страница')`, `test/lib/cookie-consent/parse.spec.js` → `describe('Общее/cookie-consent/parse')`, `test/integration/` → `describe('Интеграция')`. Технические термины и пути — как есть (`sitemap.xml`, BEM, SEO, `title`).
- Хелпер [`test-helpers/route-params.js`](../test-helpers/route-params.js) — параметры для вызова роут-хендлеров (в хостах и core).
- [`test-helpers/dom-fixture.js`](../test-helpers/dom-fixture.js) — generic `setupDomFixture(options)` / `teardownDomFixture()` на `happy-dom`; project-specific wrapper — в хосте. Опции (`html`, `url`, `settings` — тип [`types/dom-fixture.d.ts`](../types/dom-fixture.d.ts)) возвращают окно как `Window & typeof globalThis`, поэтому спеки не пишут `new Window()`, не присваивают `globalThis.window` и не делают `delete globalThis.…`: снятие — `afterEach(teardownDomFixture)`.
  - Найденные элементы сужаются через `instanceof` окна: `assert.ok(el instanceof window.HTMLInputElement)` — фикстура экспортирует в глобали лишь часть конструкторов, поэтому `HTMLInputElement` без `window.` в спеке недоступен.
- [`test-helpers/db-teardown.js`](../test-helpers/db-teardown.js) — `useDbTeardown()` для spec с MySQL.
- [`test-helpers/integration-fixture.js`](../test-helpers/integration-fixture.js) — `useIntegrationFixture({ createApp })` (HTTP-сервер, prefetch `buildPages`, `getMarkup`); `registerMarkupValidationTests(fixture)` — BEM, HTML, Open Graph; `getIntegrationBuildPages()` — страницы из `getSiteConfig().buildPages` (по умолчанию без `/sitemap.xml`).
- [`test-helpers/privacy-route-tests.js`](../test-helpers/privacy-route-tests.js) — `registerPrivacyRouteTests(privacyRoute, { hasEmail?, patterns? })`; базовый набор политики — в [`test/test-helpers/privacy-route-tests.spec.js`](../test/test-helpers/privacy-route-tests.spec.js).
- [`common/templates/sitemap-xml.js`](../common/templates/sitemap-xml.js) — `createSitemapXmlRoute`, `renderSitemap`, `renderSitemapUrl`; см. [`test/templates/sitemap-xml.spec.js`](../test/templates/sitemap-xml.spec.js).

## Хосты

- `npm test` — `npm run build` + `node --test --test-isolation=process "test/**/*.spec.js"` с `--import site-core/tools/register-vendors.js`.
- Spec зеркалит слои хоста: `test/lib/` → `app/common/lib/`, `test/server/` → `app/server/lib/`, `test/templates/`, `test/routes/`, `test/integration/`.
- Слой: утилиты и шаблоны — напрямую; маршруты — `GET` хендлера; integration — HTTP (BEM, HTML, контент страниц).
- Integration: `useIntegrationFixture({ createApp })` + `registerMarkupValidationTests(fixture)`; project-specific suites — в `test/integration/` хоста с `fixture.getMarkup`.
