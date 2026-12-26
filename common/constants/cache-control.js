// Контракт «ответ персонализирован» для трёх слоёв: SSR-ответ (route-dispatcher),
// nginx (проксирует заголовок как есть) и генерируемый `/sw.js` (такое не хранит).
// Признак задаётся одним местом — скрипт получает его интерполяцией.

const NON_CACHEABLE_DIRECTIVE_PATTERN = /(?:^|,)\s*(?:max-age=0|no-cache|no-store|private)\b/iu;

const PRIVATE_NO_STORE = 'private, no-store';

export { NON_CACHEABLE_DIRECTIVE_PATTERN, PRIVATE_NO_STORE };
