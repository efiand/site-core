#!/usr/bin/env node

import { runSuiteLanguageCheck } from './lib/check-suite-language.js';

// Русский заголовок сюиты — конвенция ядра и изданий, а не словарь издания: правило общее,
// поэтому включено в `lint-static-check` — на хосте его гоняет `site-core-lint`.
process.exit(runSuiteLanguageCheck(process.cwd()));
