# Changelog

Формат — [Keep a Changelog](https://keepachangelog.com/ru/1.1.0/), версии — [SemVer](https://semver.org/lang/ru/).

## [1.17.0] - 2026-12-31

### Added

- [tools/check-regexp-naming.js](tools/check-regexp-naming.js) (логика — [tools/lib/check-naming.js](tools/lib/check-naming.js) — `checkRegexpNaming`, `collectRegexpDeclarations`, `countRegexpElements`, `formatRegexpNamingViolations`, `runRegexpNamingCheck`): машинная часть суффикса `_REGEXP` (§ «Именование» и § «Константы модуля» [agents/code-style.md](agents/code-style.md)), которую Biome не покрывает. Четыре находки: модульное выражение названо camelCase; модульное UPPER_SNAKE без суффикса или с суффиксом не по значению (массив литералов требует `_REGEXPS`); выражение в локальной UPPER_SNAKE-константе (независимое от аргументов — в модуль, собранное из аргументов — в camelCase); строка под именем с суффиксом `_REGEXP` — суффикс обещает `RegExp`, а значение читается как текст. `new RegExp(шаблон, флаги)` суффикса не требует: там имя называет сборку, а не готовое значение. В отличие от глагольной проверки правило **включено** в `lint-static-check` ([package.json](package.json), [tools/lib/lint-static-check.js](tools/lib/lint-static-check.js)) — суффикс описывает тип значения, а он в любом издяти тот же, под него не нужно переписывать чужое дерево. Объявления внутри шаблонных литералов не читаются: исходник сервис-воркера и фикстура теста — текст, который код порождает. Граница после флагов в `REGEXP_HEAD_REGEXP` обязательна: без неё `/^\/([^/]+)\/([^/]+)$/.exec(адрес)` обрывался бы на слэше внутри класса `[^/]` и объявление читалось как литерал, хотя значение объявления — результат `exec`. Смешанный массив (`[строка, регэксп]`) находкой не считается — проверке судья только однозначные значения. Проверки — [test/tools/check-naming.spec.js](test/tools/check-naming.spec.js). **Хост:** правок в именах не требует — проверка прогнана по всем хостовым деревьям и не находит ни одного нарушения: они уже называются по канону, гейт красным не вспыхнет. Нарушение видно и в `site-core-lint`, и в CI, где линтер не запускается, — вызовом `checkRegexpNaming` из своей спеки.
- [server/lib/hyphenate.js](server/lib/hyphenate.js) (`hyphenateRu(text, { skipRegions })`, `stripSoftHyphens(html, regions)`): список регионов, из которых мягкие переносы вырезаются, — параметр вызывающей стороны. Причина: `hyphens: none` разрыва по U+00AD не отменяет — мягкий перенос считается ручной точкой разрыва и уважается при любом значении свойства, поэтому CSS не снимает то, что вставил `hyphenateRu`. Проверено на собранном хостовом HTML: в одном издании 30 826 переносов внутри 2015 блоков `.content--centered` (1008 страниц), в другом — 327 внутри 18 — при том, что [client/css/blocks/content.core.css](client/css/blocks/content.core.css) объявляет этот модификатор как «центрирование без переносов и висячих союзов». Списка регионов по умолчанию в ядре нет: ядро не рендерит ни навигацию, ни футер, ни строку копирайта и не знает их разметку — знает только вызывающая сторона. Функция обратно совместима: без `skipRegions` выдача не меняется (проверено сравнением). Регионы обязаны нести флаг `g` — `replaceAll` без него бросает. `stripSoftHyphens` экспортируется отдельно: ею снимаются переносы и с уже собранного HTML, когда правка идёт после `hyphenateRu`. Colocated тип — [server/lib/hyphenate.d.ts](server/lib/hyphenate.d.ts) (`HyphenateRuOptions`; имя с суффиксом `Ru`, потому что `HyphenateOptions` занято декларацией пакета `hyphen` в [types/hyphen.d.ts](types/hyphen.d.ts)), проверки — [test/server/hyphenate.spec.js](test/server/hyphenate.spec.js): каждый кейс сперва доказывает, что регион найден и переносы в нём есть, и только потом — что после снятия их ноль.
- [test-helpers/css-structure-tests.js](test-helpers/css-structure-tests.js) (`registerCssStructureTests`, `collectCssStructureViolations`), [test-helpers/naming-tests.js](test-helpers/naming-tests.js) (`registerNamingTests`, `collectNamingViolations`) и [test-helpers/lint-asserts.js](test-helpers/lint-asserts.js) (`assertNoLintViolations`, `formatLintViolations`): фабрики хостовых специков поверх проверок `tools/lib/check-*.js` — та логика, что до сих пор жила продублированной в `test/styles/structure.spec.js` и `test/project/naming.spec.js` каждого издания. Фабрика снимает с хоста дубли: CSS-дерево читается одним вызовом `checkCssStructure` на весь набор правил (а не по правилу), нарушения раскладываются по ним самим, а заголовки тестов и формат отчёта `file:line — имя (деталь)` держит ядро (`RULE_TITLES` и `formatLintViolations`) — формулировка проверки не переписывается в каждом репозитории; именование собирает те же три проверки, что объявлены ядром (`checkFunctionNaming`, `checkRegexpNaming`, `checkTemplateSuffix`). Разница между ними одна и та же во всех изданиях: спеки снимаются только у проверки `Template` (их значения — готовые страницы, названные по смыслу, без маркера `/* html */`), поэтому у неё отдельный `templateSkippedDirs` со значением по умолчанию `['test']` — иначе первый же прогон после перепина дал бы ложные находки (замер: 93→1 в ядре, 37→0, 22→0 и 7→2 у изданий). Сборщик отделён от регистрации (`collect*` не трогает `describe`/`test`), чтобы хост мог построить свой отчёт или вызвать проверку из своего `before`. Наборы правил и глаголы — параметры (`rules`, `verbs`, `skippedDirs`): хост остаётся строже ядра там, где хочет. Colocated типы — [test-helpers/css-structure-tests.d.ts](test-helpers/css-structure-tests.d.ts), [test-helpers/naming-tests.d.ts](test-helpers/naming-tests.d.ts), [test-helpers/lint-asserts.d.ts](test-helpers/lint-asserts.d.ts); опции — [types/css-structure-tests.d.ts](types/css-structure-tests.d.ts), [types/naming-tests.d.ts](types/naming-tests.d.ts), `LintViolation` и `MaskLiteralsOptions` в [types/tools.d.ts](types/tools.d.ts). Проверки — [test/test-helpers/](test/test-helpers/): фабрика регистрируется на чистом дереве и проходит, а на фикстуре с нарушением каждая проверка отдаёт ровно свои находки (числа сверяются `deepEqual`, а не `length > 0`). **Хост:** `#core/test-helpers/*` уже есть в хостовых `imports` — записи добавлять не нужно; при перепине `test/styles/structure.spec.js` и `test/project/naming.spec.js` сжимаются до вызова фабрик, а локальные `HOST_VERBS`, `formatViolations` и `assertNoViolations` снимаются.
- [tools/check-lang-markers.js](tools/check-lang-markers.js) (логика — [tools/lib/check-lang-markers.js](tools/lib/check-lang-markers.js)): машинная часть § «Шаблонные литералы разметки» [agents/code-style.md](agents/code-style.md), которую Biome не покрывает, — обе половины связи «маркер ↔ литерал». `marker-template` ловит `/* html */` перед `'…'`, `"…"` и перед именем переменной: такой комментарий не включает ни подсветку `es6-string-html`, ни проверку суффикса `Template` (та ищет маркер перед шаблоном), а только делает правку похожей на выполненную конвенцию. `markup-marker` ловит шаблон, чьё содержимое начинается с `<` и содержит тег, но маркера нет: без него язык виден только когда литерал дочитан до конца. Разметкой не считается то, где `<` не начинает тег (`x < y`, `<3`), и не находка первый аргумент `new RegExp(…)` / `RegExp(…)` — там содержимое шаблона и есть шаблон поиска, а не литерал языка. Сканер читает файл блоками (комментарий, строка, шаблон, регулярный литерал) и спускается в `${…}`, поэтому маркер относится тому литералу, перед которым стоит, а кавычка внутри класса (`` `/['"`]/u` ``) не открывает строку и не заглушает файл дальше. Неизвестный идентификатор правила даёт `RangeError`, лишние каталоги снимаются `skippedDirs`. Проверка входит в `lint-static-check` ([package.json](package.json), [tools/lib/lint-static-check.js](tools/lib/lint-static-check.js)): её гоняют `npm run lint`, pre-commit и CI site-core, на хосте — `site-core-lint`. Colocated тип — [tools/lib/check-lang-markers.d.ts](tools/lib/check-lang-markers.d.ts) и алиасы `LangMarkerOptions`, `LangMarkerViolation`, `SourceBlock` в [types/tools.d.ts](types/tools.d.ts) (хост импортирует модуль из своей спеки как `#core/tools/lib/check-lang-markers.js`), проверки — [test/tools/check-lang-markers.spec.js](test/tools/check-lang-markers.spec.js).
- [tools/lib/check-asset-version.js](tools/lib/check-asset-version.js) (`checkAssetVersion`, `collectChangedFiles`, `readCommittedRegistry`, `readVersionRegistry`, `parseVersionRegistry`, `formatAssetVersionViolations`, `runAssetVersionCheck`, `DEFAULT_LINKS`, `DEFAULT_REGISTRY_FILE`), [tools/check-asset-version.js](tools/check-asset-version.js) и [test-helpers/asset-version-tests.js](test-helpers/asset-version-tests.js) (`registerAssetVersionTests`, `collectAssetVersionViolations`): машинная часть § «Кеш-бастинг (хосты)» — счётчик `version.*`, двинутый без основания. Основания читаются из незакоммиченной правки: `git diff --name-only HEAD` (видит и индекс, и диск) плюс `ls-files --others`, — без второго новый файл блока невидим, и его правка читалась бы как `unrelated-bump`. Три находки: `unrelated-bump` (счётчик двинулся, а файлов ключа и пина `site-core` в правках нет), `over-bumped` (инкремент больше единицы за правку) и `unlinked-key` (нового `version.*` нет к чему привязать). Обратное — файлы ключа меняются, а счётчик стоит, — находкой не считается: инкремент законно принадлежит другой правке той же пачки, и гейт на каждой из них требовал бы `+1` на каждый коммит. Проверка судит правку, а не цикл выпуска: ей нужен только HEAD, — она работает на неполном клоне CI и в издании без отметок выпуска, а дельту ≤ 1 держит индукцией по коммитам (каждая правка проверяется у себя в дереве, а не относительно «последнего релиза»). Реестр читается по маске не-кода ([`maskLiterals`](tools/lib/source-literals.js)): `version: {` из комментария-примера открыл бы блок, который тот же комментарий и закрывает, и счётчик оказался бы выдуманным; значение, собранное из выражения (`CSS: Number(…)`), не читается и не судится. В `lint-static-check` гейт не входит — у ядра нет ни реестра `version`, ни правок в нём; на хосте его регистрирует фабрика: по тесту на ключ (в отчёте видно, какой счётчик двигается не так), а дерево без реестра в HEAD даёт пропуск, а не молчание. Colocated типы — [tools/lib/check-asset-version.d.ts](tools/lib/check-asset-version.d.ts) и [test-helpers/asset-version-tests.d.ts](test-helpers/asset-version-tests.d.ts), опции и находка — `AssetVersionOptions`, `AssetVersionViolation`, `AssetVersionSuite`, `AssetVersionTestsOptions` в [types/tools.d.ts](types/tools.d.ts) и [types/asset-version-tests.d.ts](types/asset-version-tests.d.ts). Проверки — [test/tools/check-asset-version.spec.js](test/tools/check-asset-version.spec.js) (13 кейсов: обе находки, чистая правка, новый файл, правка в индексе, пин как основание, ключ без привязки, пустой список связей, реестра нет в HEAD и в рабочем дереве, комментарий-пример) и [test/test-helpers/asset-version-tests.spec.js](test/test-helpers/asset-version-tests.spec.js) (4: фабрика проходит на чистом дереве, находки раскладываются по ключам, дерево без реестра даёт пропуск); фикстура — [test/_fixtures/host-registry-repo.js](test/_fixtures/host-registry-repo.js). Гейт доказан мутацией: снятие каждого шага (маска, `ls-files`, эталон `HEAD`, каждое из трёх условий, `**` в glob, фильтр по ключу в фабрике, пропуск без реестра) роняет свой кейс — 15 из 15. Замер по четырём изданиям: 0 находок — всюду дельта единичная (efiand `CSS 12 → 13`, raskatov `CSS 4 → 5`), lidija ещё не выпускалась (реестра нет в HEAD), у well правок нет. **Хост:** в `test/project/` достаточно вызвать `registerAssetVersionTests({ links })` из своей спеки; `#core/test-helpers/*` уже есть в хостовых `imports`, а `DEFAULT_LINKS` покрывают `src/client/**` — дополнять связи нужно только изданию с нестандартными путями. `version.CSS` / `version.JS` при перепине не двигать: сама проверка их и судит.
- [tools/lib/source-literals.js](tools/lib/source-literals.js) (`maskLiterals`, `isRegexpPosition`, `REGEXP_BODY_REGEXP`): разбор исходника на код и не-код — один на все гейты. У проверок нет AST: они считают фигурные скобки и ищут объявления строками, и такой сканер слеп там, где литерал ломает его состояние. `maskLiterals` вытесняет пробелами комментарии и содержимое строк и шаблонных литералов, оставляя кавычки на месте; длина и переводы строк сохраняются, поэтому смещения, найденные в погашенном тексте, читаются в исходнике, а номера строк и колонок отчёта не уезжают. Режима два, по типу потребителя: кому нужна только граница блока — тот читает маску (`blankRegexps: true` гасит и регулярный литерал, иначе кавычка внутри `/class="([^"]*)"/u` открывает фантомную строку), а кто читает значение литерала — просит копию (`checkRegexpNaming`). `isRegexpPosition` отвечает на вопрос, который не выносится в шаблон: слэш после границы значения начинает литерал, а после операнда — это деление; перевод строки между знаком `=` и литералом форматтер оставляет, поэтому класс границы читается с обязательным пробельным символом на конце. `REGEXP_BODY_REGEXP` дочитывает литерал целиком: класс символов и escape держат слэш внутри тела, закрывающим считается первый неэкранированный слэш вне класса. Colocated тип — [tools/lib/source-literals.d.ts](tools/lib/source-literals.d.ts), опции — `MaskLiteralsOptions` в [types/tools.d.ts](types/tools.d.ts), проверки — [test/tools/source-literals.spec.js](test/tools/source-literals.spec.js): граница литерала и деления, сохранение длины и переводов строк, оба режима `blankRegexps`, слэш и кавычка внутри класса символов. `maskComments` остаётся в [tools/lib/check-naming.js](tools/lib/check-naming.js): имя опубликовано в её colocated типе с 1.16.0, перенос ради внутреннего удобства сломал бы API изданий. **Хост:** правок не требует — своих посимвольных сканеров в изданиях нет (обход `tools/`, `app/`, `src/`, `test/` четырёх деревьев), а `#core/tools/*` в `imports` нужен только тем, кто пишет проверку поверх своего дерева: гейты ядра разрешаются изнутри ядра.

### Changed

- § «Кеш-бастинг (хосты)» [agents/code-style.md](agents/code-style.md): основание двинуть `version.*` записано обоими — правка связанных файлов **или** правка пина `site-core` (он попадает в URL ассета как `&core=` и промахивает кеш сам), плюс снят предыдущий вариант формулировки, переводивший отсчёт на «выпущенную версию»: издание не ведёт ни тегов, ни помеченных выкладок (замер: у четырёх изданий тегов нет вовсе, `[deploy]` стоит в сообщениях одного коммита raskatov и пяти коммитов well), — сравнение с таким маркером дало бы ложную находку там, где счётчик уже отдан читателю. Отдельным пунктом — прежняя вторая половина («не дублируй инкремент в тех же правках»): инкремент один за правку, а не на число редактирований, четыре блока в `src/client/css/**` дают `CSS: 7 → 8`, а не `→ 11` (замер по изданию: коммит «Обновление тарифов» поднял `version.CSS` с 7 до 11 и `JS` с 2 до 3 за один коммит; «те же правки» читались как один блок редактирований, а не как цикл выпуска). Завышение платит промахом кеша у всех читателей и назад не откатывается, поэтому текст сопровождается гейтом (см. Added) — с ним формулировка держится не только на чтении. **Хост:** кода не касается; текст дойдёт до `agents/site-core` (symlink в установленную копию) только при перепине.
- § «Порядок в модуле» [agents/code-style.md](agents/code-style.md): правило «top-level исполняемый код — после функций» разъяснено там, где оно читалось наоборот. **Побочный эффект инициализации импорта** — настройка объекта, который читают функции ниже (`sharp.cache(false)` / `sharp.concurrency(1)` в [server/lib/process-image.js](server/lib/process-image.js), `purify.addHook(…)` в [server/lib/prepare-text.js](server/lib/prepare-text.js), `setSiteConfig({ routes })` в [config/app.host.example.js](config/app.host.example.js)), — стоит рядом с этим объектом: сразу после импортов либо сразу после константы, которая его собрала. В хвосте такой вызов читается как шаг одной функции, хотя обязан отработать до первого использования объекта, — эти три файла переставлять не нужно. То же правило применено к спекам: `describe` / `after` — исполняемый код, поэтому хелперы поднимаются над ними ([test/lib/service-worker-script.spec.js](test/lib/service-worker-script.spec.js), [test/server/route-dispatcher.spec.js](test/server/route-dispatcher.spec.js), [test/tools/build-static-pages.spec.js](test/tools/build-static-pages.spec.js), [test/test-helpers/naming-tests.spec.js](test/test-helpers/naming-tests.spec.js)). Машинной проверки нет — [tools/check-const-order.js](tools/check-const-order.js) глядит UPPER_SNAKE-константы, а не вызовы. Фикстуры имени в последней заодно приведены к паре «имя ↔ тип значения»: тела с `.test()` заменены на `.replace()`, а объявления получили сигнатуру `@type {(value: string) => string}` — чтобы эталонный модуль не обещал значение, возвращая булево (состав находок в `deepEqual` не изменился). **Хост:** гейт не вспыхнет — проверки нет; на хостовых деревьях из 10 вызовов инициализации ниже функций стоит один, в `app/server/lib/app.js` (строка 39) — его поднять после импортов.
- [agents/code-style.md](agents/code-style.md): § «Именование» — исключение в правиле «Юникод литералами» для **невидимых** знаков (U+00AD): литералом мягкий перенос не отличается от пробела, теряется при правке, форматировании и не виден в дифе, поэтому он пишется escape'ом в именованной константе или регулярке. Там же записана связка имени с типом возвращаемого значения: функция, возвращающая `boolean`, — предикат (`is*` / `has*` / `should*`), а не `get*` / `format*`, так же, как `_REGEXP` называет выражение, а `Template` — фрагмент разметки; прежде `is*` числился только исключением из правила глагола, а булев тип был указан лишь для переменных и свойств, поэтому функция с именем `format*` и `return RE.test(…)` в теле формально правила не нарушала. § «Комментарии» — запрет внутреннего провенанса в tracked-файлах («раньше было …, теперь …», «до правки гейт молчал»): комментарий описывает текущий механизм, история появления меняется в CHANGELOG. § «Архитектура SSR (хосты)» — пункт «Мягкие переносы» о `hyphenateRu`/`skipRegions` и о том, что `hyphens: none` разрыв по U+00AD не отменяет. § «Линтинг и типы» — `check-regexp-naming` в гейтах, правило «посимвольный разбор исходника» (сканер читает текст после [`maskLiterals`](tools/lib/source-literals.js), а тот, кому нужно содержимое литерала, различает регулярку через `isRegexpPosition`), маска применена и к границам блоков констант, и к телам типов, а вызовы проверок именования и структуры CSS описаны через фабрики `registerNamingTests` / `registerCssStructureTests`.
- § «Шаблонные литералы разметки» [agents/code-style.md](agents/code-style.md): связь маркера с литералом записана в обе стороны. Маркер относится к шаблонному литералу, а не к значению — перед `'…'` и перед именем переменной он не включает ничего, поэтому разметку переводят в бэктики, оставляя маркер («маркер не нужен, потому что это строка» оставляет фрагмент нечитаемым и выключает проверку именования); и обратно — разметка в шаблонном литерале обязана быть помечена. Оба правила машинные, см. пункт Added.
- [agents/testing.md](agents/testing.md): правило «Страж доказывают мутацией» — проверка, которая сторожит свойство выдачи (типографика, мягкие переносы, кеш-бастинг, структура CSS), обязана быть непустой: перед тем как оставить её, порти защищаемое значение и убедись, что спека краснеет; внутри одного теста держатся оба конца — «мишень существует» рядом с «нарушение поймано / снято». В список фабрик добавлены `registerCssStructureTests`, `registerNamingTests`, `registerAssetVersionTests` и `test-helpers/lint-asserts.js`.
- [tools/lib/run-git.js](tools/lib/run-git.js) (`runGit`): вызов git вынесен из [tools/lib/check-changelog-release.js](tools/lib/check-changelog-release.js) (−17 строк там), потому что его же читает проверка счётчиков `version` — `git show HEAD:…` и `git diff --name-only HEAD`. Команды, штатно падающие на чужом дереве (файла нет в HEAD, репозитория нет вовсе), глушат stderr и отдают `null`: проверка на таком дереве молчит, а не печатает `fatal:` в отчёт линтера. **Хост:** API не касается — модуль читают только гейты ядра.

### Fixed

- [tools/lib/check-const-order.js](tools/lib/check-const-order.js): блок UPPER_SNAKE читается по маске не-кода ([`maskLiterals`](tools/lib/source-literals.js) с `blankRegexps: true`), а не по сырому исходнику. Посимвольный сканер не знал регулярных литералов: кавычка внутри класса символов (`/class="([^"]*)"/u`) открывала фантомную строку до следующей кавычки, и весь блок констант ниже становился невидимым — гейт проходил вакуумно ровно в тех файлах, где литералы и живут. Маской закрыты и границы сравнения — `checkFileModuleConstFunctionPlacement` берёт имена, конец блока (`findLastUpperSnakeConstStatementEnd`) и начало функции (`getTopLevelFunctions`) из одного погашенного текста: пока имена читались по маске, а границы по сырому исходнику, вердикт зависел от того, какой из сканеров споткнулся, — при правильном порядке находка появлялась там, где её нет, и пропадала там, где нарушение есть. По дереву ядра расхождение измерено на [tools/lib/check-lang-markers.js](tools/lib/check-lang-markers.js): сырое чтение видит 9 констант и 10 функций вместо 13 и 13 и ставит конец блока на смещение 1585 вместо 2383. Тот же дефект был снят для `getTopLevelFunctions` в 1.16.0; `maskLiterals` даёт общий разбор, поэтому регулярки гасятся и в режиме чтения имён (`checkRegexpNaming`), и в режиме маски (`blankRegexps`) — различие нужно потому, что проверка имён читает значение литерала, а сканеру порядка достаточно, чтобы литерал не мешал. Регресс — [test/tools/check-const-order.spec.js](test/tools/check-const-order.spec.js): фикстура с `CLASS_REGEXP` и переставленными ниже именами красная, фикстура с `class="` и `{}` внутри классов символов даёт находку только когда константа действительно стоит ниже функции (мутация — снять маску в границах — роняет ровно этот кейс). **Хост:** новых нарушений нет — после починки проверка прогнана по ядру и всем хостовым деревьям и не находит ни одного; в самом ядре вскрылся один давно живой переставленный блок в [tools/lib/check-naming.js](tools/lib/check-naming.js) (`LEADING_SPACE_REGEXP` стоял ниже `LINE_COMMENT_BODY_REGEXP`) — порядок поднят. `version.CSS` / `version.JS` не двигать: в выдачу хоста правка не входит.
- [tools/lib/check-function-order.js](tools/lib/check-function-order.js): `getTopLevelFunctions` и `findLastTopLevelConstEnd` читают текст после [`maskLiterals`](tools/lib/source-literals.js) (см. Added). Сброса кавычки в конце строки, которым проверка обошлась в 1.16.0, мало: он лечит только строчные кавычки. `{` внутри класса символов (`/[^{}]*{/u`) сдвигал глубину тела, `findFunctionBodyEnd` отдавал -1, и объявление молча исчезало из списка вместе с проверкой порядка; бэктик внутри ``/`/u`` открывал шаблон и глушил весь файл ниже. Замер на текущих исходниках ядра: сырой сканер видит на четыре верхних объявления меньше в двух файлах — [tools/lib/check-type-order.js](tools/lib/check-type-order.js) 18 → 20 и [tools/lib/source-literals.js](tools/lib/source-literals.js) 1 → 3; после починки слепых файлов нет ни в одном из пяти деревьев (ядро, efiand, lidija, raskatov, well). Регресс — [test/tools/check-function-order.spec.js](test/tools/check-function-order.spec.js): снять маску в `getTopLevelFunctions` — краснеют ровно оба новых кейса (скобка в теле литерала и бэктик в регулярке перед перестановкой).
- [tools/lib/check-type-order.js](tools/lib/check-type-order.js): граница тела, имена полей и список верхних объявлений читаются по той же маске на четырёх входах (`findMatchingBrace`, `findTypeBodies`, `getDirectMemberNames`, `getModuleLevelDeclarationNames`), два самописных автомата состояния строки сняты (+27 −65 к 1.16.0). Непарная `'` в значении поля (`separator: "'"`) закрывала фантомную строку не там, и поля ниже переставали быть членами верхнего уровня; `{` из примера в JSDoc над полем наращивал глубину, парная скобка не находилась, и порядок в этом типе не проверялся вовсе; `declare const` и `type` внутри комментария считались объявлениями — алфавит требовался там, где кода нет. По настоящим `.d.ts` пяти деревьев находок это не меняет (расхождений 0): починка снимает молчаливый пропуск, а не красит дерево. Снятие маски по одной точке роняет свой кейс в [test/tools/check-type-order.spec.js](test/tools/check-type-order.spec.js): `getDirectMemberNames` — перестановку за комментарием с фигурной скобкой, `getModuleLevelDeclarationNames` — строку внутри комментария, `findMatchingBrace` — отдельный прямой кейс на возвращаемое смещение (функция экспортируется и вызывается на сыром исходнике); маска в `findTypeBodies` сегодня дублирует маску `getDirectMemberNames` и на находки не влияет — она держит поиск объявлений на том же тексте, что и границы тел.
- [tools/lib/check-typography.js](tools/lib/check-typography.js): `extractLiterals` различает регулярный литерал и деление — через `isRegexpPosition` по хвосту кода перед слэшем (`REGEXP_CONTEXT_LENGTH = 24`: проверяется только граница, поэтому хвост хранится обрезком). Типографике маска не подходит — она читает содержимое литералов, ей нужен разбор (см. Added). До починки кавычка внутри класса символов открывала фантомный литерал, сканер терял границу `${…}` и продолжал чтение не с того места. Замер на фикстурах: пропущенная находка — `const QUOTE_REGEXP = /['"]/gu;` перед шаблоном с висячим союзом (до: находки нет, после: она есть на строке 2); фантомная — тот же класс внутри интерполяции (до: правится ``")} и стул`;`` как будто это текст, после: находки нет); скобки в классе символов и деление `width / 2` остаются без изменений — ветка не срабатывает там, где не должна. На хостовых `app/` и `src/` — 0 → 0 находок. Мутация: обнулить условие регулярки в `extractLiterals` — краснеют оба новых кейса [test/tools/check-typography.spec.js](test/tools/check-typography.spec.js). **Хост:** правок не требует — гейты читают файлы репозитория, в бандлы ничего не входит, `version.CSS` / `version.JS` не двигать; после починки все порядковые проверки (function-order, blank-lines, jsdoc, const-order, type-order) дают 0 находок по пяти деревьям. Видимое следствие только в комментарии издания: в lidija `app/server/lib/page.js` класс в `COPYRIGHT_REGEXP` назван целиком именно из-за слепоты этого сканера — после перепина оговорку можно снять (правка хоста, в ядро не входит).

**Хост:** перепин на `1.17.0`. В `app/server/lib/page.js` вызов `hyphenateRu(pageTemplate)` получает список `skipRegions` — регулярки с `g` на те регионы, где набор не должен рваться (строка копирайта, заголовки, навигация); там, где guard не имеет `skipRegions` вовсе, в собранном HTML остаются 470 переносов в 36 блоках строки копирайта и 76 в 17 заголовках, а там, где переносы снимаются локальной функцией уже после `hyphenateRu`, копирайт чист, но в заголовках h2 утекают 67 переносов в 16 блоках — при перепине такая функция заменяется на `skipRegions` или `stripSoftHyphens` из ядра. Это правка отдачи текста, поэтому вместе с ней `version.JS` не двигается (серверный код в бандлы не входит), а вот инкремент `version.CSS` прошлым релизам не обязан. Хостовые спеки структуры CSS и именования переписываются на фабрики (см. пункт Added). `npm run lint` после перепина добавляет две проверки — `check-regexp-naming` и `check-lang-markers`; на дереве ядра обе зелёные, три хостовые находки сняты (два маркера ушли с обычной строки и с имени переменной, один непомеченный якорь помечен).

## [1.16.0] - 2026-12-29

### Added

- [common/lib/quote-text.js](common/lib/quote-text.js) (`quoteText`): текст в кавычках «ёлочками» без повторного обрамления. Обрамлённой считается строка, у которой первый символ — открывающая кавычка, а последний — закрывающая (любая из типографских и ASCII); кавычки внутри строки обрамлением не считаются, пробелы по краю снимаются до проверки, пустой (или из одних пробелов) текст остаётся пустым — пустая пара кавычек читается как опечатка. Функция названа по тексту, а не по заголовку: правило не зависит от того, что именно обрамляется (в хосте им же кавычатся названия произведений). Colocated тип — [common/lib/quote-text.d.ts](common/lib/quote-text.d.ts) (хост импортирует как `#core/common/lib/quote-text.js`), проверки — [test/lib/quote-text.spec.js](test/lib/quote-text.spec.js).
- [common/lib/format-count-with-noun.js](common/lib/format-count-with-noun.js) (`formatCountWithNoun(count, forms)`): число с существительным в нужной форме русского счёта и неразрывным пробелом — «1 произведение», «2 произведения», «45 произведений». `forms` — три формы подряд: для «1», для «2-4» и для «5-20»; собственной таблицы склонений в ядре нет, словарь остаётся у хоста. Форма берётся по последнему числительному (служебная `getPluralFormIndex` не экспортируется), поэтому составные числа считаются по последней цифре — «43 произведения», «101 произведение», — кроме 11-14. Colocated тип — [common/lib/format-count-with-noun.d.ts](common/lib/format-count-with-noun.d.ts), проверки — [test/lib/format-count-with-noun.spec.js](test/lib/format-count-with-noun.spec.js).
- [common/lib/format-date-by-precision.js](common/lib/format-date-by-precision.js) (`formatDateByPrecision(date, precision)`): дата с известной точностью — несуществующие день и месяц не выдумываются: год показывается годом, месяц — «август 1941», полный день — `DD.MM.YYYY`. Точность приходит параметром, а не выводится из строки: в данных coarse-дата хранится целиком (`1975-01-01` как заполнитель неизвестного дня), и по ней не отличить «известен день» от «известен только год». Назывной падеж (`MONTHS_RU_NOMINATIVE`) живёт в ядре — в отличие от таблицы склонений, оставленной хосту в `formatCountWithNoun`: месяцы закрыты календарём и не зависят от текста, а интерфейс ядра русскоязычный. Пустой вход и вход не-дата дают пустую строку, месяц вне календаря — год. Разделитель месяца и года — обычный пробел: `typograf` на настройках `createTypographer` его не склеивает (в исходной подписи автора «Март 2003» — тот же пробел). Заимствовано из хостового `workDateDisplay`, где таблица месяцев была локальной. Colocated тип — [common/lib/format-date-by-precision.d.ts](common/lib/format-date-by-precision.d.ts) и `SiteDatePrecision` в [types/datetime.d.ts](types/datetime.d.ts) (хост импортирует как `#core/common/lib/format-date-by-precision.js`), проверки — [test/lib/format-date-by-precision.spec.js](test/lib/format-date-by-precision.spec.js).
- [common/lib/normalize-datetime.js](common/lib/normalize-datetime.js) (`truncateDatetime(value, precision)`): machine-readable дата без заполнителя — `1994-01-01` при точности «год» даёт `1994`, при «месяц» — `1994-01`; точность `day` оставляет результат `normalizeDatetime` как есть, вместе со временем (обрезка до `YYYY-MM-DD` убила бы sitemap `lastmod`, которому нужен точный момент). Значение берётся из `normalizeDatetime`, поэтому ISO `…T…` и формат БД усекаются до той же даты, а неразобранный вход даёт пустую строку. Формы `YYYY` и `YYYY-MM` — не самодеятельность: `datetime` у `<time>` спецификацией допускает «valid month string», а четыре и более ASCII-цифры читаются как год; `html-validate` формат `datetime` не проверяет вовсе (проверено на `1994-13`, `19` и `1994 года` — все проходят), так что опора здесь на спецификацию, а не на гейт. Colocated тип дополнен, проверки — [test/common/normalize-datetime.spec.js](test/common/normalize-datetime.spec.js).
- [common/lib/typographer.js](common/lib/typographer.js) (`createTypographer`): единая настройка `typograf` для ядра и хостов — раньше правила объявлялись внутри [server/lib/prepare-text.js](server/lib/prepare-text.js) и нигде более, теперь у проверки и у рендера один источник. Locale `['ru', 'en-US']`; включается `common/nbsp/afterNumber` («24 августа» склеивается неразрывным пробелом — в typograf правило выключено по умолчанию); выключаются `common/punctuation/quoteLink` — переносит кавычку внутрь тега ссылки и ломает разметку шаблона — и `ru/punctuation/exclamation` — схлопывает «!!» и «!!!» в один знак, а в художественном тексте это авторская интонация (одинарную «,,» продолжает снимать включённый `common/punctuation/delDoublePunctuation`). Правила передаются конструктором через `enableRule` / `disableRule`. Colocated тип — [common/lib/typographer.d.ts](common/lib/typographer.d.ts) (хост импортирует как `#core/common/lib/typographer.js`), проверки — [test/lib/typographer.spec.js](test/lib/typographer.spec.js): каждое решение сравнено с дефолтным экземпляром typograf.
- [tools/lib/prune-stale-pages.js](tools/lib/prune-stale-pages.js) (`pruneStalePages(dir, keptFiles)`): снимает `index.html`, которых нет в только что записанном множестве, и каталоги, освободившиеся после них. Других имён обход не касается (шрифты, картинки, манифесты, `robots.txt` сборка не генерирует), пустые от рождения каталоги остаются, отсутствующий каталог даёт нулевой результат без ошибки. [test/tools/prune-stale-pages.spec.js](test/tools/prune-stale-pages.spec.js).
- [tools/check-css-structure.js](tools/check-css-structure.js) (логика — [tools/lib/check-css-structure.js](tools/lib/check-css-structure.js)): самопроверка структуры CSS — `@media` в конце файла и свои классы в файле блока. Правила берутся ровно из § «CSS (BEM)» [agents/code-style.md](agents/code-style.md): по умолчанию работают `media-last` и `own-block`, остальные (`media-unique`, `media-plain`, `own-element`) включаются флагом `rules` — ядро их не предписывает и чужие деревья под них не правит; неизвестный идентификатор даёт `RangeError`, иначе опечатка в `rules` выглядела бы зелёным прогоном. Классы, которые своим блоком быть не могут, снимаются `allowedClasses`. Файлы `.core.css` по умолчанию пропускаются — на хосте это symlink'и postinstall, а правит их ядро, поэтому собственный CLI вызывает проверку с `includeCoreFiles: true` и поправкой на DOM стороннего редактора (`tox*` в [client/css/blocks/editor.core.css](client/css/blocks/editor.core.css)). Обход файлов общий с `check-css-hex` ([tools/lib/collect-css-files.js](tools/lib/collect-css-files.js)). Проверка входит в `lint-static-check` ([package.json](package.json), [tools/lib/lint-static-check.js](tools/lib/lint-static-check.js)): её гоняют `npm run lint`, pre-commit и CI site-core, на хосте — `site-core-lint`. Colocated тип — [tools/lib/check-css-structure.d.ts](tools/lib/check-css-structure.d.ts) и алиасы в [types/tools.d.ts](types/tools.d.ts) (хост импортирует модуль из своей спеки как `#core/tools/lib/check-css-structure.js`), проверки — [test/tools/check-css-structure.spec.js](test/tools/check-css-structure.spec.js).
- [tools/lib/check-naming.js](tools/lib/check-naming.js) (`checkFunctionNaming`, `checkTemplateSuffix`): машинная часть § «Именование» [agents/code-style.md](agents/code-style.md), которую Biome не покрывает, — глагол на первом месте и суффикс `Template` у фрагментов разметки. Имя ищется во всех формах объявления (объявление функции, стрелочная константа, функция в значении свойства, метод объекта); комментарии снимаются до поиска, иначе подпись из JSDoc (`(callback: (…) => void) => void`) давала бы нарушение, а `.d.ts` не читаются вовсе — имена там выбирает библиотека, а не репозиторий. Глаголы — закрытый список (`DEFAULT_FUNCTION_VERBS`), который хост дополняет (`verbs`), а не заменяет: новое слово появляется вместе с сознательной правкой именования. Имена, заданные контрактом (методы роута, `constructor`, `default`, `main`), снимаются `allowedNames`, префикс переопределяемой реализации (`defaultResolveRequest`) не мешает проверке остатка имени. Проверка **не** входит в `lint-static-check`: список глаголов собран под дерево ядра, и под него не правятся чужие издания — хост вызывает функции сам из своего теста, чтобы нарушение было видно и в CI, где линтер не запускается. Colocated тип — [tools/lib/check-naming.d.ts](tools/lib/check-naming.d.ts) и алиасы в [types/tools.d.ts](types/tools.d.ts) (хост импортирует как `#core/tools/lib/check-naming.js`), проверки — [test/tools/check-naming.spec.js](test/tools/check-naming.spec.js).
- [client/css/common/global.core.css](client/css/common/global.core.css): хелпер `._acute` — ударение там, где стоят `._separated` и `._small`. Пустой `<span class="_acute"></span>` сразу после ударной гласной дорисовывает U+0301 гарнитурой `--font-sans-serif` (фолбэк — системный `sans-serif`) при `line-height: 1rem`. Причина именно в гарнитуре: в подмножестве serif-шрифта хоста (`times-new-roman-400.woff2`) U+0301 отсутствует по `cmap`, браузер берёт знак из системного фолбэка и уводит его от глитфа, а в рубленом подмножестве (`verdana-400.woff2`) есть `acutecomb` с нулевой выключкой. Заимствовано из хостового БЭМ-блока `.acute` (`src/client/css/blocks/acute.css`): правило не блоковое, а утилитарное, и нужно обоим изданиям страницы.

### Changed

- [common/templates/time.js](common/templates/time.js) (`renderTimeTag`): опция `precision` (`SiteDatePrecision`, по умолчанию `day`) убирает заполнитель и из `datetime`, и из текста — `<time datetime="1994">1994</time>` вместо `<time datetime="1994-01-01">1994</time>` там, где день в данных не известен. Локальный `formatDateDisplay` снят, текст без `text` строится `formatDateByPrecision(date, precision)`; дата, не разобранная как `SiteDatetimeInput`, остаётся текстом без `datetime` (ветка `|| dateValue` повторяет прежний pass-through).
- [common/templates/article-work-schema.js](common/templates/article-work-schema.js) (`renderArticleHead`): поле `createdPrecision` (`SiteDatePrecision`, по умолчанию `day`) в `ArticleWorkMeta` — `dateCreated` усекается до известной точности через `truncateDatetime`. Данных схема не теряет: год по-прежнему назван в `copyrightYear`, который теперь выводится из `createdTime`, а несуществующее 1 января читается машинным читателем как утверждение о точной дате. `datePublished` не трогается — это снимок файла публикации, а не дата написания.
- [types/article-work.d.ts](types/article-work.d.ts) (`ArticleWorkMeta`) и [common/templates/article-work-schema.js](common/templates/article-work-schema.js) (`renderArticleWorkHead`): поле `bookId` называется `bookSlug` — в схеме значение идёт фрагментом `@id` серии (`${baseUrl}/#<слаг>`), то есть это слаг страницы сборника, а не отдельный идентификатор. Совместимого чтения старого имени нет: не переименованное поле дало бы в `isPartOf` фрагмент `#undefined`. **Хост:** поле переименовывается в `articleWork` (`app/server/lib/work-page.js`); из остальных хостов `articleWork` передаёт одно издание (проверено обходом `articleWork`/`bookId` по проектам), его правка — при ближайшем перепине.
- [types/article-work.d.ts](types/article-work.d.ts) (`ArticleWorkMeta`) и [common/templates/article-work-schema.js](common/templates/article-work-schema.js) (`renderArticleWorkHead`): поле `copyrightYear` снято, год копирайта выводится из `createdTime` через `formatDateByPrecision(createdTime, 'year')`. По хостам проверено, что отдельного значения там никогда не было: в изданиях это `date.split('-')[0]` / `date.slice(0, 4)` — та же дата написания. Год берётся не `truncateDatetime`, а `formatDateByPrecision`, потому что `normalizeDatetime` короткую форму `1959` не разбирает, а плашку копирайта нужно ставить и когда день неизвестен. Если года в данных нет, снимаются и `copyrightYear` в схеме, и `<meta name="copyright">` — раньше при пустом годе выводилась плашка «© Автор, » с висячей запятой. Кейсы в [test/templates/article-work-schema.spec.js](test/templates/article-work-schema.spec.js): год в схеме и в `<meta>` из даты, без года — ни поля, ни плашки. **Хост:** в `app/server/lib/work-page.js` снимается строка `copyrightYear: year,`; локальная `year` остаётся — она передаётся в `renderCopyright` и подставляет текущий год, когда дата не известна.
- [tools/lib/check-typography.js](tools/lib/check-typography.js): кроме string-литералов `app/**/*.js` проверяются `app/**/*.html` — файлы контента. Обход давал только `.js`, поэтому тела произведений никогда не видели типографа: линт говорил «чисто» при полностью разбитой висячими предлогами разметке. Текст берётся между тегами (`<script>`/`<style>` пропускаются) и разбирается построчно — перенос стиха не схлопывается в пробел; offset'ы считаются прямо по исходнику, поэтому небезопасный символ (`<`, `>`, `&`, перевод строки) блокирует свою позицию, а не всю строку; `&nbsp;` до сравнения декодируется в неразрывный пробел. Кавычки в html-файле правятся (литерала, которому они мешают, там нет), в `.js` — как раньше. Замены, меняющие длину («...» → «…», «Л.Н. Толстой»), остаются в репорте на ручную правку. `--write` чинит и файлы контента; настройка правил берётся из `createTypographer`.
- [tools/lib/build-static-pages.js](tools/lib/build-static-pages.js): после генерации страниц вызывается `pruneStalePages` для `./public` и `./app/__` — артефакты прежней сборки больше не остаются в дереве (переименованный сборник или изменённый слаг оставляли страницы, которых нет в sitemap, но которые отдаёт nginx), в лог пишется счётчик удалённых файлов и каталогов. Путь записи вынесен в `getPageTargetPath`, `access`-проба заменена на идемпотентный `mkdir({ recursive: true })`. Кейс в [test/tools/build-static-pages.spec.js](test/tools/build-static-pages.spec.js): страница прежней сборки снимается вместе с освободившимися каталогами, `public/images/back.webp` и `public/cookie-consent.js` остаются.
- [server/lib/prepare-text.js](server/lib/prepare-text.js): экземпляр typograf берётся из `createTypographer`, локальные `enableRule` / `disableRule` сняты. Поведение меняется в одном месте: `ru/punctuation/exclamation` больше не схлопывает «!!» в «!».
- [agents/code-style.md](agents/code-style.md) («JavaScript и DOM»): конвенция — вложенные тернарники не пишутся, второе условие выносится в отдельную константу или в `if` / `return`. Машинной проверки нет: у Biome 2.6 правила `noNestedTernary` (ни в `complexity`, ни в `nursery`) не существует, `recommended` его тоже не включает — только конвенция.
- [common/templates/select.js](common/templates/select.js), [common/templates/textarea.js](common/templates/textarea.js), [test/lib/service-worker-script.spec.js](test/lib/service-worker-script.spec.js), [tools/lib/link-dev-config.js](tools/lib/link-dev-config.js): единственные вложенные тернарники разведены по константам и `if` — разметка та же (у `label` меняется только индентация внутри литерала), `match` заглушки кеша раньше отдавал `Response` из тернарника в `return`. Проверка платформы в `link-dev-config.js` вынесена в `IS_WINDOWS` — обращений было три. **Хост:** правок не требует.
- Формат разметки в шаблонах приведён к правилу «пробел у тега — в шаблоне, не в значении атрибута»: в [common/templates/time.js](common/templates/time.js) необязательные `class` и `datetime` больше не приклеены к имени тега (`` `<time${classAttribute}>` ``), а собираются списком через `join(' ')` — как `renderCookieConsentBannerAttributes` в [common/templates/cookie-consent.js](common/templates/cookie-consent.js). Приклеенная интерполяция ломала HTML-подсветку `/* html */` — `time.js` был единственным таким местом в ядре (просканированы `client/`, `common/`, `server/`, `test-helpers/`, `tools/`). Лишний пробел в сыром выводе (`` `<time >` ``) убирает `minifyHtml` — поведение `collapseWhitespace` проверено запуском. Правило закреплено в [agents/code-style.md](agents/code-style.md) («Шаблонные литералы разметки»), в [test/templates/time.spec.js](test/templates/time.spec.js) переведены два ожидания с пустыми атрибутами. **Хост:** правок не требует — на минифицированном выводе отличий нет.
- Имена функций приведены к конвенции «с глаголом» ([agents/code-style.md](agents/code-style.md), «Именование»): ищущее/читающее — глаголом (`htmlTextRanges` → `findHtmlTextRanges`, `jsdomTextNodes` → `readJsdomTextNodes`, `sourceFiles` → `walkSourceFiles`), строящее — `build*` / `split*` в [tools/lib/check-typography.js](tools/lib/check-typography.js) (`htmlLineUnit` → `buildHtmlLineUnit`, `unitsOfLiteral` / `unitsOfHtmlLiteral` → `splitLiteralUnits` / `splitHtmlLiteralUnits`), невидимые символы в репорте делает видимыми глагол (`visible` → `showInvisibleChars`, локальная `preview` → `formatPreview`), обработчик — `on*` (локальные `handler` → `onNodeChange` в [client/components/editor.js](client/components/editor.js), `resizeHandler` → `onResize` в [client/lib/cookie-consent/reserve.js](client/lib/cookie-consent/reserve.js)), фабрика фикстур — `create*`, не `make*` и не существительное (`appSource` / `htmlSource` → `createJsHostRoot` / `createHtmlHostRoot`, `makeRepo` → `createRepo`, `makeHostRoot` → `createHostRoot`, `markdownRoot` → `createMarkdownRoot`, `publicTree` → `createPublicRoot`), модуль предиката — с тем же именем, что и экспорт: [tools/lib/host-has-bundle-build.js](tools/lib/has-host-bundle-build.js) → [tools/lib/has-host-bundle-build.js](tools/lib/has-host-bundle-build.js) (`hostHasBundleBuild` → `hasHostBundleBuild`), в [tools/lib/upgrade-site-core-pin.js](tools/lib/upgrade-site-core-pin.js) `withSiteCoreTag` → `replaceSiteCoreTag` (модуль подменяет пин, а не возвращает тег). Предлог на первом месте запрещён и в прежнем коде: `to*` — предлог, а не глагол, поэтому `toPosixPath` → `normalizePathSlashes` ([tools/lib/install-pre-commit.js](tools/lib/install-pre-commit.js)). Существительное на первом месте снято и в экспорте: `slugToFamilyName` → `getFamilyNameFromSlug` ([common/lib/parse-font-filename.js](common/lib/parse-font-filename.js), colocated тип и порядок объявлений следуют за ним), и в локальной заглушке Метрики: `ymStub` → `queueMetrikaCommand` ([client/lib/init-yandex-metrika.js](client/lib/init-yandex-metrika.js)) — имя по действию (команда кладётся в очередь), а не по роли переменной. Предлог `was*` не входит в разрешённые префиксы предиката (`is*`/`has*`), а проверка возвращает состояние в текущий момент: `wasLayoutScrolledToBottom` → `isLayoutScrolledToBottom` ([client/lib/cookie-consent/reserve.js](client/lib/cookie-consent/reserve.js) — вместе с двумя вызовами и порядком объявления; локальная `wasAtBottom` остаётся — она фиксирует состояние до перерасчёта резерва). Омоним `list` (сущ. «список» и глаг. «перечислять») из имён функций снят: `listClassNames` / `listRuleSelectors` / `listTopLevelLines` в [tools/lib/check-css-structure.js](tools/lib/check-css-structure.js) → `collectClassNames` / `collectRuleSelectors` / `collectTopLevelLines` (префикс `collect*` уже держит сбор — `collectCssFiles`, `collectJsFiles`, `collectReleaseHeadings`), `listFunctionNames` в [tools/lib/check-naming.js](tools/lib/check-naming.js) → `collectFunctionNames` (colocated тип и спека следуют за именем), `'list'` убран из `DEFAULT_FUNCTION_VERBS` — закрытый список глаголов больше не пропускает омоним. Само правило закреплено в [agents/code-style.md](agents/code-style.md) («Именование»: первое слово — глагол, предлог и существительное на первом месте под запретом; пункт о непокрываемых Biome именах дополнен). В [test/tools/check-changelog-release.spec.js](test/tools/check-changelog-release.spec.js) хелпер назван `runGitAsSpec`, а не `runGit`: в [tools/lib/check-changelog-release.js](tools/lib/check-changelog-release.js) уже есть неэкспортируемый `runGit` с другими семантиками. Глобальный слот `window.__siteCoreCookieConsentReserveResizeHandler` сохранён как есть — он типизирован в [types/global.d.ts](types/global.d.ts) и зеркалится генератором [common/lib/cookie-consent/reserve-inline.js](common/lib/cookie-consent/reserve-inline.js); `defaultRequireAuthForPath` / `defaultResolveRequest` в [server/lib/route-dispatcher.js](server/lib/route-dispatcher.js) и `cacheFirst` / `staleWhileRevalidate` в [common/lib/service-worker-script.js](common/lib/service-worker-script.js) тоже не переименованы — первые обязаны отличаться от одноимённых полей опций, вторые имена стратегий Cache API, попадающие в собранный `sw.js`. Порядок блоков пересчитан, `check-function-order` проходит. **Хост:** правок не требует — переименованы внутренние хелперы и символы, которые хост не импортирует; содержимое бандлов то же, `version.CSS` / `version.JS` не двигать.
- Модульные регулярные выражения приведены к единому суффиксу `_REGEXP` ([agents/code-style.md](agents/code-style.md), «Именование»): рядом жили `*_PATTERN` (`DATE_PARTS_PATTERN`, `NON_CACHEABLE_DIRECTIVE_PATTERN`, `BIOME_SCHEMA_PATTERN`, `USES_PATTERN`), `*_REGEX` (`CANONICAL_STEM_REGEX`) и голые существительные — переименованы ≈45 имён в [tools/lib/check-naming.js](tools/lib/check-naming.js), [tools/lib/check-css-structure.js](tools/lib/check-css-structure.js), [tools/lib/check-typography.js](tools/lib/check-typography.js), [tools/lib/check-changelog-release.js](tools/lib/check-changelog-release.js), [tools/lib/check-const-order.js](tools/lib/check-const-order.js), [tools/lib/check-css-hex.js](tools/lib/check-css-hex.js), [tools/lib/check-css-text-decoration.js](tools/lib/check-css-text-decoration.js), [tools/lib/check-rolldown-wasm-lockfile.js](tools/lib/check-rolldown-wasm-lockfile.js), [tools/lib/check-type-order.js](tools/lib/check-type-order.js), [tools/lib/upgrade.js](tools/lib/upgrade.js), [tools/lib/upgrade-biome-schema.js](tools/lib/upgrade-biome-schema.js), [tools/lib/upgrade-github-actions.js](tools/lib/upgrade-github-actions.js), [tools/lib/upgrade-site-core-pin.js](tools/lib/upgrade-site-core-pin.js), [common/lib/format-date-by-precision.js](common/lib/format-date-by-precision.js), [common/lib/normalize-datetime.js](common/lib/normalize-datetime.js), [common/lib/parse-font-filename.js](common/lib/parse-font-filename.js), [common/lib/parse-site-core-git-pin.js](common/lib/parse-site-core-git-pin.js), [common/constants/cache-control.js](common/constants/cache-control.js). Суффикс называет тип значения: по нему читатель ждёт `RegExp`, а не строку с шаблоном. Массив литералов — множественное число: `FUNCTION_SHAPES` → `FUNCTION_SHAPE_REGEXPS`. Регэксп, не зависящий от аргументов, поднят в модуль и больше не пересоздаётся в каждом вызове: `pattern` в `getMetaPropertyValues` ([common/lib/validate-og-markup.js](common/lib/validate-og-markup.js)) → модульная `META_TAG_REGEXP`, `htmlTemplateRegex` в `transform` ([config/rolldown-minify-html-plugin.js](config/rolldown-minify-html-plugin.js)) → модульная `HTML_TEMPLATE_REGEXP`, а `exec`-цикл переведён на `for (… of code.matchAll(…))`, чтобы `lastIndex` не переходил между файлами. Локальным регэксп остаётся только когда шаблон собран из параметров (`new RegExp(…)` в `common/lib/highlight.js`, `tools/lib/upgrade-github-actions.js`). Само правило обобщено на любую константу, не зависящую от параметров функции ([agents/code-style.md](agents/code-style.md), «Константы модуля»): литерал или таблица объявляются один раз в модуле, а не пересоздаются в каждом вызове или на каждой итерации; если значение выводится из чего-то, имя не UPPER, но зависимость не от аргументов (импорт, окружение) — объявление всё равно в модуле. По нему подняты `dashSide` → `DASH_SIDE` ([common/lib/log.js](common/lib/log.js)) и пересоздаваемая в цикле таблица `encodings` → `ENCODINGS` ([server/lib/process-image.js](server/lib/process-image.js)) — у последней снят мёртвый средний элемент (дедуп `[ext, , encode]` его пропускал), чтобы ссылки на `*_OPTIONS` жили только в замыканиях и алфавитный порядок констант не упёрся в TDZ. Порядок объявлений пересчитан, Biome-форматтер раздвинул длинные переносы. **Хост:** из переименованных имён наружу отдаётся только `NON_CACHEABLE_DIRECTIVE_PATTERN` — ни один хост его не импортирует (проверено по `app/`, `src/`, `test/`, `tools/`); в генерируемом `/sw.js` идентификатор живёт в локальном скоупе скрипта, содержимое бандла по смыслу не меняется.
- Фрагменты разметки в продакшен-коде названы с суффиксом `Template`/`_TEMPLATE` ([agents/code-style.md](agents/code-style.md), «Именование»): значение переменной держит готовый HTML-фрагмент, а имя без суффикса называло бы его ролью или видом блока. Локальные константы: `bannerAttributes` → `bannerAttributesTemplate` ([common/templates/cookie-consent.js](common/templates/cookie-consent.js)), `adminCssLink` / `clientEntryScript` → `adminCssLinkTemplate` / `clientEntryScriptTemplate` ([common/templates/page-assets.js](common/templates/page-assets.js)), `authorMeta` / `articleHead` → `authorMetaTemplate` / `articleHeadTemplate` ([common/templates/page.js](common/templates/page.js)). `checkTemplateSuffix` их не ловил: срабатывает только по первой строке объявления, а там `= getUrlMeta` / `= renderPageAssetsFn` без скобок; выровнены и пропущенные им `urlMeta` → `urlMetaTemplate`, `pageAssetsMarkup` → `pageAssetsTemplate` ([common/templates/page.js](common/templates/page.js)). Голое `template` в `handleError` ([server/lib/route-dispatcher.js](server/lib/route-dispatcher.js)) суффикса не получает: значение — готовая страница, а имя называет поле возвращаемой модели `{ statusCode, template }`, по которому читают кеш (`pages-cache`), данные роута (`routeData`) и `res.end`; вызов `renderPage` в первой строке объявления маркер `checkTemplateSuffix` считает фрагментом (готовую страницу от фрагмента он не отличает; о том сказано в JSDoc проверки), но по дереву ядра проверка не запускается — `check-naming` вне `lint-static-check`, а хост прогоняет её по своему дереву и снимает `test/`. **Хост:** правок не требует — все семь имён локальны внутри функций `render*` и наружу не отдаются; выводимая разметка не меняется.
- Комментарии, привязанные к сущностям, приведены к JSDoc-формату `/** … */` с пустой строкой над блоком ([agents/code-style.md](agents/code-style.md), «Комментарии»): `//`-строки над `AMBIENT_FILE`, `BLOCK_COMMENT`, `CLOSING_LINE`, `DEFAULT_ALLOWED_NAMES`, `DEFAULT_FUNCTION_VERBS`, `DEFAULT_PREFIX`, `FUNCTION_SHAPES`, `LINE_COMMENT`, `MARKUP_FRAGMENT`, `PREPOSITION_LAST`, `RENDER_VALUE` и соседними UPPER_SNAKE в [tools/lib/check-naming.js](tools/lib/check-naming.js), над `ALL_CSS_STRUCTURE_RULES`, `BLOCK_FILE`, `MEDIA_CONDITION` и `@param`-строками функций в [tools/lib/check-css-structure.js](tools/lib/check-css-structure.js), над `FOREIGN_LOCKFILE_NAMES` в [tools/lib/upgrade.js](tools/lib/upgrade.js), над `IS_WINDOWS` в [tools/lib/link-dev-config.js](tools/lib/link-dev-config.js), над `CLOSERS` в [common/lib/quote-text.js](common/lib/quote-text.js) и над `NBSP` в [test/lib/format-count-with-noun.spec.js](test/lib/format-count-with-noun.spec.js) переведены в блочные комментарии. Внутри функций и однострочные `@ts-expect-error` остаются `//` (в теле JSDoc не работает, директива TypeScript обязана быть строчной). **Хост:** правок не требует.
- Реэкспорты сняты: модуль выставляет только собственные объявления, потребитель читает оригинал по его пути — правило закреплено в [agents/code-style.md](agents/code-style.md) («Порядок в модуле»). Убрано: `hasHostBundleBuild` из [tools/lib/build.js](tools/lib/build.js) (спека [test/tools/build.spec.js](test/tools/build.spec.js) импортирует модуль напрямую — ровно ради изоляции от `db.js` проверка и выносилась в 1.7.4, реэкспорт возвращал тяжёлый импорт обратно), `createEntityDump` из [server/lib/db-dump.js](server/lib/db-dump.js) ([test/tools/dump.spec.js](test/tools/dump.spec.js) давно читает `db-dump-entity.js`), `compareIdentifiers` и `getExpectedAlphabeticalOrder` из [tools/lib/check-type-order.js](tools/lib/check-type-order.js) (тест компаратора переехал в [test/tools/compare-identifiers.spec.js](test/tools/compare-identifiers.spec.js) — зеркало `tools/lib/compare-identifiers.js`), `getHtmlPrefixAttribute` и `getOgTypeValues` из [test-helpers/og-markup.js](test-helpers/og-markup.js) (их проверки — в [test/common/validate-og-markup.spec.js](test/common/validate-og-markup.spec.js), по слою оригинала), `parseConsentCookie` из [client/lib/cookie-consent/storage.js](client/lib/cookie-consent/storage.js) — кейс был дублем [test/lib/cookie-consent/parse.spec.js](test/lib/cookie-consent/parse.spec.js), снят и сам тест; colocated `.d.ts` приведены в соответствие ([test-helpers/og-markup.d.ts](test-helpers/og-markup.d.ts), [client/lib/cookie-consent/storage.d.ts](client/lib/cookie-consent/storage.d.ts)). Снят и неиспользуемый экспорт `ROLLDOWN_CONFIG` из [tools/lib/has-host-bundle-build.js](tools/lib/has-host-bundle-build.js) — константа нужна только внутри модуля. `SITE_CORE_VERSION` остаётся единственным исключением: типизированный фасад [common/lib/asset-version.js](common/lib/asset-version.js) к генерируемому gitignored `common/generated/site-core-version.js`, своих деклараций у которого нет. **Хост:** правок не требует — ни один из семи хостов снятые имена из core не импортирует (проверено по `app/`, `src/`, `test/`, `tools/`).
- [client/css/common/global.core.css](client/css/common/global.core.css): мелкий ярус `._small` понижает и набор внутри себя — объявляет `--content-font-size: var(--small-font-size, 0.85rem)`. Строки `.content` берут кегль из контракта блока, а не из шрифта родителя, и правило `.content p` специфичнее хелпера, поэтому без переменной `._small` внутри блока снижал только межстрочный. Следствие для набора: сниженный кегль — это ярус, а не форма текста, поэтому врезка стиха в прозу собирается миксом `class="content content--poem _small"`, а [client/css/blocks/content.core.css](client/css/blocks/content.core.css) знает лишь модификаторы формы `--prose`/`--poem`/`--centered`; правило `.content p, .content li` получает комментарий об источнике кегля. **Хост:** элемент под ярус выбирает разметка, решение гибкое: в данных врезки помечается обёртка (`<div class="_small">`), одиночный абзац держит класс сам (`<p class="_small">`), а фрагмент строки понижается вложенным `span` — охват тем и различается; где мелкий межстрочный ломает сетку (линованная бумага), ярус подгоняется хостовой `--small-line-height`.
- [client/css/blocks/content.core.css](client/css/blocks/content.core.css): `--poem` держит набор блока целиком — `width: fit-content` (стих сжимается по самой длинной строке, а не растягивается на колонку; замер в Chrome даёт ровно те же ширину и края, что `display: table`, но без табличного контекста) и `margin-inline: var(--content-poem-margin-inline, auto)` (по дефолту — по центру). Хостовой микс роли с `display: table; margin-inline: auto` (`layout__verse`) становится избыточным: центрирование строфы входит в её набор, а не в позицию среди соседей, поэтому автоотступ разрешён и в § «Запрещено задавать у BEM-блока внешние отступы» добавлена эта оговорка. **Хост:** `layout__verse` снимается из шаблона и из `blocks/layout.css`; до перепина микс можно оставить как мост — свойства совпадают, конфликта нет.

**Хост:** перепин на `1.16.0`, затем хостовые дубли снимаются в пользу импорта: `quoteTitle` из `app/common/lib/quote-title.js` → `quoteText` из `#core/common/lib/quote-text.js` (поведение то же, добавлена ветка пустого входа), счётчик с формой слова (`worksCount` в `app/server/lib/work-info.js`) → `formatCountWithNoun(count, WORK_FORMS)`. Далее `npm run lint:fix`: проверка видит файлы контента, и там, где они не набраны, автофикс ставит неразрывные склейки (в одном из изданий — ~15 000 строк); замены, меняющие длину, линт оставляет на ручную правку и печатает точные `file:line`. Сборка хоста больше не требует внешней зачистки `public/` от старых страниц. CSS-слой тоже меняется (`._acute`), поэтому после перепина в хосте поднимается `version.CSS` в `app/common/configure-site.js`; хостовый блок `.acute` с `@import` из `main.css` снимается, разметка ударения переименовывается в `class="_acute"`. Таблица `MONTHS_NOMINATIVE` и разбор строки в `workDateDisplay` (`app/server/lib/work-info.js`) снимаются в пользу `formatDateByPrecision(date, precision)` — формат тот же, приоритет исходной подписи и дата публикации остаются политикой хоста, поэтому `workDateDisplay` остаётся, но сжимается до адаптера полей. Та же точность приезжает в машинный слой: хостовый `DatePrecision` (`day`/`month`/`year`/`publication`) отображается в `SiteDatePrecision` (`publication` → `year`, раз на виду у неё только год), и полученное значение передаётся одним `precision` и в `renderTimeTag`, и в `articleWork.createdPrecision` (`app/server/lib/work-page.js`) — оба выводят дату написания, и обоим заполнитель дня не нужен. После этого `datetime` на странице произведения — `1959` вместо `1959-01-01`, и проверка `dateCreated` в `test/server/page.spec.js` ждёт усечённое значение. JS-ассеты правки не касаются (серверный код в бандлы не входит), `version.JS` не меняется.

Структуру CSS и именование закрывают тонкие хостовые спеки — свою логику в тесте держать больше не нужно: `test/styles/structure.spec.js` вызывает `checkCssStructure` из `#core/tools/lib/check-css-structure.js` с полным набором `ALL_CSS_STRUCTURE_RULES` (хост строже ядра — `media-unique`, `media-plain` и `own-element` остаются его флагом), `test/project/naming.spec.js` — `checkFunctionNaming` и `checkTemplateSuffix` из `#core/tools/lib/check-naming.js`. Поэтому в `package.json` `imports` добавляется `"#core/tools/*": "site-core/tools/*"` (ядро свои `exports` для `tools/*` уже открыло). Проверка структуры, включённая в `lint-static-check`, находит нарушения и у других изданий: три правила в `src/client/css/blocks/rules.css` (строки 95, 100, 105) стоят ниже первого `@media` и должны быть перенесены вверх.

### Fixed

- [tools/lib/check-function-order.js](tools/lib/check-function-order.js): посимвольные сканеры гейта закрывают литералы `'` и `"` на границе строки (служебная `closeQuoteAtLineEnd`; состояние сохраняют только шаблонный литерал и перевод строки, взятый обратным слэшем). Сканер не знает ни регулярных литералов, ни комментариев: непарная `"` внутри `/class="([^"]*)"/u` (кавычка стоит и в символьном классе) или апостроф в `//`-комментарии переводили его в режим строки до конца файла, ниже такой строки `function` не находились вовсе, и гейт проходил вакуумно — неотслеженными оставались и порядок функций, и пустые строки между ними, и размещение `const` в роутах. Проверки — [test/tools/check-function-order.spec.js](test/tools/check-function-order.spec.js) (функции после непарной кавычки находятся, шаблонный литерал через перевод строки не разрывается). Второй дефект того же рода остаётся: `findFunctionBodyEnd` тоже не знает регулярных литералов, и `{` внутри `/^\s*type\s+(\w+)\s*=\s*\{/u` ломает счёт фигурных скобок — функция выпадает из списка (в [tools/lib/check-type-order.js](tools/lib/check-type-order.js) так теряются две). **Хост:** гейт начинает видеть файлы, раньше проходившие вакуумно. На хостовых деревьях новых находок нет (в `test/data/work-info.spec.js` из четырёх видимых верхних функций стали видны восемь, порядок в файле алфавитный), но там, где порядок действительно не сводился, проверка красная. В самом ядре так вскрылись два файла — [common/lib/validate-og-markup.js](common/lib/validate-og-markup.js) и [tools/lib/check-type-order.js](tools/lib/check-type-order.js), блоки функций в них расставлены по алфавиту (поведение не меняется: объявления поднимаются).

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

- [`.gitattributes`](.gitattributes) — `* text=auto eol=lf` (LF и в индексе, и в checkout), `binary` для изображений/шрифтов/архивов (в наборе есть `*.avif` — он отслеживается в хостах) и `eol=crlf` для `*.bat`/`*.cmd`. `end_of_line = lf` в `.editorconfig` описывает редактор, а не индекс: без git-правила CRLF попадает в коммит и остаётся в репозитории — в core такой файл один (`*.conf`), в хостах до 15. Копия приезжает вместе с пином в `node_modules/site-core/.gitattributes`. **Хост:** скопировать `.gitattributes` в корень и коммитить (symlink не подходит: Git читает атрибуты при checkout и `add`, то есть до `npm install`), затем разово `git add --renormalize .` — меняется только перенос строк. У текущих изданий файл создан; текстовые файлы с CRLF в индексе остались в двух изданиях — 15 файлов (`.serena/**`, `AGENTS.md`, `agents/*.md`) в одном и один `.serena/.gitignore` в другом — renormalize за тобой. [`agents/workflow.md`](agents/workflow.md) («Gitattributes»), [`agents/code-style.md`](agents/code-style.md) («Линтинг и типы»), [`docs/migration.md`](docs/migration.md) («Git-атрибуты»).

### Changed

- Markdownlint (пресет [`config/markdownlint.core.jsonc`](config/markdownlint.core.jsonc), [`tools/lib/lint-markdown.js`](tools/lib/lint-markdown.js)): `ignores` — `[".serena/**"]` (в 1.11.0 был пуст). Служебные памяти Serena перегенерируются инструментом, их разметку авторы репозитория не контролируют. Список повторяется отрицаниями в аргументах: `markdownlint-cli2` объединяет `config` по одному правилу, а `ignores` собственным файлом хоста заменяет целиком — на командной строке его не переопределить. В [`.vscode/settings.json`](.vscode/settings.json) добавлен `markdownlint.configPointer: "/config"` — пресет является файлом опций `markdownlint-cli2`, правила лежат во вложенном объекте `config`. Чтение `ignores` — через `jsoncParse` (`markdownlint-cli2/parsers/jsonc`), ambient-объявление в [`types/toolchain.d.ts`](types/toolchain.d.ts); тесты — [`test/tools/lint-markdown.spec.js`](test/tools/lint-markdown.spec.js). Документировано в [`agents/code-style.md`](agents/code-style.md) («Markdown») и [`agents/workflow.md`](agents/workflow.md) («Markdownlint»). **Хост:** правок не требует — после обновления пина памяти `.serena` не линтятся, редактор видит тот же набор, что и CLI.
- Хостовый `.gitignore` сведён к [`config/gitignore.host.example`](config/gitignore.host.example): строку `logs` получили два издания, одно из них — ещё и `app/__`, третье — `tmp`, порядок строк `public/*` выправлен, в шапке — отсылка на эталон. Три файла стали идентичными, host-only строки (`dump.sql`, `pictures`, `public/vendors`) не затронуты; отслеживаемых файлов под новыми игнорами нет. В эталон добавлена шапка о том, что `.gitattributes` коммитится (в отличие от symlink-артефактов postinstall). **Хост:** правка только в репозиториях хостов.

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
- [`client/css/blocks/content.core.css`](client/css/blocks/content.core.css): внутри `--prose` межэлементный ритм гасится (`--content-spacing: 0` на модификаторе) — разделителем абзацев служит абзацный отступ, `margin-top` сверху лишь разрывает выровненный текст. Выравнивание `--prose` — через переменную `--content-prose-text-align` (дефолт `justify`). **Хост:** там, где рукописная редакция не знала `justify`, ставится `--content-prose-text-align: start`, и `--content-spacing: 0` в обеих редакциях (строки стихов и сказок идут впритык, разделитель — `._separated`); где `--prose` не используется, ритм `1rem` не затронут.
- Хосты не держат стилей по классу `.content`: где две редакции — `src/client/css/blocks/content.css` и `manuscript/blocks/content.css` удалены, роль узла в потоке — БЭМ-миксы родительского блока в `layout.css` обеих редакций (`.layout__text` — `flex-grow: 1` и print-склейка, `.layout__verse` — `display: table; margin-inline: auto`), где карточка — она переехала в собственный блок `blocks/card.css` (`.content card` в `app/server/routes/privacy.js`). `.content--intro` (позиционный `margin-bottom`) не вводится: разрыв после блока задаёт следующий элемент (в рукописной редакции — `.layout__text + .layout__title { margin-top: 1.5rem }` в `manuscript/blocks/layout.css`); у блока `.content` внешних маржинов нет ни в одном хосте.

## [1.10.2] - 2026-12-20

### Added

- [`client/css/common/global.core.css`](client/css/common/global.core.css): базовая нормализация — reboot-слой (`html` c `--scroll-behavior`/`--transition` + `@media (prefers-reduced-motion)`, `body { margin: 0; text-wrap: pretty }`, `p`/`ul, ol` с обнулёнными отступами) и база тегов `a, button { color: inherit; text-decoration-thickness: from-font; text-decoration-skip-ink: none }` (единая толщина и skip-ink подчёркивания во всех браузерах; проявлялось на кнопке «Настройки cookie» — `[data-cookie-consent-settings]`), `img { max-width: 100%; height: auto }`. **Хост:** `@import url("common/global.core.css")` в `main.css` **перед** `common/global.css` — база идёт первым слоем, host-слой (`global.css`) переопределяет базу (цвет ссылки, линия подчёркивания); нормализация и `thickness`/`skip-ink` в хостовых и классовых стилях не дублируются (где слой уже был — порядок импортов выровнен, где его не было — импорт добавлен).
- [`tools/check-typography.js`](tools/check-typography.js) — типографическая проверка текстов хоста: string-литералы `app/**/*.js` сверяются с typograf (зависимость core, те же правила, что у `prepareText`) — «висячие» союзы/предлоги без неразрывного пробела, дефисы, кавычки; template-литералы, начинающиеся с `<`, разбираются как HTML (JSDOM — только текстовые узлы); пробелы нормализуются до сравнения. Встроена в `site-core-lint --write` ([`tools/lint.js`](tools/lint.js)) — часть `lint:fix`; в site-core проверка пропускается (нет `app/`).
- [`config/nginx.host.example.conf`](config/nginx.host.example.conf) — эталон nginx-конфига static-деплоя хоста (`tools/prod/main.conf`): `location ^~ /__` + `error_page`, `location = /sw.js` с `expires -1`, явное повторение заголовков безопасности внутри location. Деплой nginx не перезапускает — применение вручную (`nginx -t && nginx -s reload`). Эталон добавлен в таблицу «Файлы конфигурации хоста» README, в [`docs/migration.md`](docs/migration.md) и в раздел «Прод хоста (nginx)» / таблицу миграции [`agents/workflow.md`](agents/workflow.md).
- [`client/css/blocks/content.core.css`](client/css/blocks/content.core.css) — универсальный блок простого контента `.content`: внутренняя стилизация вложенных тегов (маркеры `ul`/`ol` через `::before` вне текстового потока, вертикальный ритм, отступы заголовков) и модификаторы внутреннего поведения `--prose`/`--poem`/`--centered` (эм-тире как инлайновый маркер записан ниже универсальных маркеров при той же вложенности — победа по порядку источника при равной специфичности). Внешняя геометрия (контейнер/карточка, `flex-grow`, позиционные margin) — не в core, на хостах как БЭМ-микс. Кастомизация внутреннего — через контракт переменных `--content-font-family`/`--content-font-size`/`--content-spacing`/`--content-heading-margin-bottom`/`--content-heading-margin-top`/`--content-poem-indent`. **Хост:** `@import url("blocks/content.core.css")` в `main.css`; хостовые `blocks/content.css` сводятся к импорту и переменным (где две редакции — в обеих; где карточка — она остаётся host-миксом; где класс `content` стоит на privacy-секции — он там и остаётся). Хостовый `.content--centered`, дублирующий модификатор в обеих редакциях, — убрать `text-align`/`hyphens`/`text-wrap`, в основной оставить `flex-grow: 0`.
- [`client/css/common/forms.core.css`](client/css/common/forms.core.css) — opt-in нормализация форм (не БЭМ-блок, поэтому в `common/`, а не в `blocks/`) (`input`/`select`/`textarea`: box-sizing, обнуление, обводки focus/invalid, placeholder, appearance-ресеты) и формные хелперы `._error`/`._required::after` (цвет через общехостовую `--color-red`). База кнопки (шрифт/маржины/курсор/выделение) — в `global.core.css`, здесь не дублируется. Отличия по хостам — переменные `--input-font-family`/`--input-padding`/`--input-outline-color`/`--input-outline-focus-color`/`--input-outline-invalid-color` (префикс `--input-`: `select` и `textarea` — частные случаи поля ввода). **Хост:** `@import url("common/forms.core.css")` только у хостов с формами.
- [`client/css/common/global.core.css`](client/css/common/global.core.css): дополнения — `[hidden] { display: none !important }` (гарантирует сокрытие поверх авторского `display` и заменяет поштучные guards вида `.block[hidden]`; прецедент — хостовый `.text-link[hidden]`), база кнопки `button { margin: 0; font: inherit; cursor: pointer; user-select: none }` (фон/паддинги/бордеры со скруглением хосты назначают сами), дисплей изображений `img { display: block }` и `picture, source { display: contents }`, слой хелперов (классы после тегов, по алфавиту) `._separated`/`._separated-lg`/`._small`/`._visually-hidden` с переменными `--separated-margin`/`--separated-margin-lg`/`--small-font-size`/`--small-line-height`, сброс заголовков `h1`–`h6 { margin: 0; text-wrap: balance }` (по normalize.css платформы; ритм — в `content.core.css`). Порядок файла: теги → классы-хелперы → `@media`. **Хост:** дубли `._visually-hidden` и мёртвые `._centered`/`._hidden` удаляются, живые хелперы переезжают в core; сбросы заголовков становятся излишними — где margin-часть `h1, h2` лежала в `global.css`, где — `.content h1 { margin-top: 0 }`; `text-wrap: balance` заголовков теперь в core — убрать хостовые `.page-section__title` (`h1`) и `reboot.css` (`h1, h2`).
- [`common/constants/host-runtime-css.js`](common/constants/host-runtime-css.js) (и colocated `.d.ts`): константы `CORE_CONTENT_CSS_REL`/`CORE_FORMS_CSS_REL`/`HOST_CONTENT_CSS_REL`/`HOST_FORMS_CSS_REL`; [`tools/lib/link-dev-config.js`](tools/lib/link-dev-config.js) — `content` и `forms` в `HOST_CORE_CSS_LINKS` (symlink создаётся postinstall после публикации версии и обновления пина хоста).

### Changed

- Скрипт `lint-format` переименован в `lint:fix` — core (scripts + `pre-commit`), хосты (scripts + `pre-commit`), эталон [`config/package.host.example.json`](config/package.host.example.json) и доки. Состав: `lint-static-check` + `biome check --write` + `check-typography` (тексты `app/` хоста; в core — пропускается). **Хост:** переименовать обе строки в `package.json` до следующего коммита — hook pre-commit вызывает скрипт по имени.
- [`common/templates/page.js`](common/templates/page.js): параметры `createRenderPage` `defaultOgImage`/`defaultOgImageHeight`/`defaultOgImageWidth` переименованы в `ogImage`/`ogImageHeight`/`ogImageWidth` — публичное имя совпадает с `renderPage` (алиас `site*` — значение уровня сайта, дефолт для постраничного override; то же для `faviconPrefix`); [`types/view.d.ts`](types/view.d.ts) — поля `CreateRenderPageOptions`. **Хост:** переименовать в `app/server/lib/page.js` там, где эти параметры передаются.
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
- `test/tools/build.spec.js` зависал после прохождения тестов: импорт [`build.js`](tools/lib/build.js) подтягивал MySQL pool из [`db.js`](server/lib/db.js); проверка вынесена в [`has-host-bundle-build.js`](tools/lib/has-host-bundle-build.js).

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

- [`tools/lib/build.js`](tools/lib/build.js) (`site-core-build`): единая сборка хоста — `ensureHostRuntimeDeps`, при наличии `rolldown.config.js` rolldown + postcss (`src/client/css/*.css` → `public/bundles`), затем static pages. Кастомные параметры CLI не нужны: и там, где бандлы внешние, и там, где CSS/JS инлайнятся при static pages (rolldown через [`inline-bundle.js`](server/lib/inline-bundle.js), без `rolldown.config.js`).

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

- [`test/tools/install-pre-commit.spec.js`](test/tools/install-pre-commit.spec.js): проверка nested `@fastify/pre-commit` через временный каталог, без зависимости от локального имени каталога проекта.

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
