# Агентские конвенции site-core

Тонкий вход: содержимое — в каталоге [`agents/`](agents/), не дублируется здесь. Перед правками кода, тестами, политикой или workflow читай релевантный файл (или все — если контекст неизвестен). В хосте те же файлы — junction `agents/site-core/` → `node_modules/site-core/agents/` (ставит `site-core-postinstall`); host-only правила — в `agents/` хоста и `.qoder/rules/`, при конфликте приоритет у конвенции уровня хоста.

| Файл | О чём | Когда читать |
| ---- | ----- | ------------ |
| [`agents/communication.md`](agents/communication.md) | язык общения; термин «конвенция» | всегда |
| [`agents/code-style.md`](agents/code-style.md) | именование, порядок в модуле, комментарии, JS/DOM, CSS (BEM), SSR-архитектура, линтинг и типы, скрипты, pre-commit | при любых правках кода и конфигов |
| [`agents/privacy.md`](agents/privacy.md) | политика обработки ПДн: структура, UI-согласие, тесты | при изменениях сбора данных (Metrika, mailto, формы) и политики |
| [`agents/testing.md`](agents/testing.md) | организация тестов site-core и хостов | при написании и правке тестов |
| [`agents/workflow.md`](agents/workflow.md) | git и документация, tmp/, Serena и CodeGraph (MCP), .gitignore, GitHub Actions, релиз, миграция consumer-проекта | при git-операциях, релизе, CI, временных файлах |
