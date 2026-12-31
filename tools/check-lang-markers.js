#!/usr/bin/env node

import { runLangMarkerCheck } from './lib/check-lang-markers.js';

// Маркер называет язык содержимого литерала, а не словарь издания: правило общее для ядра и
// хостов, и включено в `lint-static-check` — на хосте его гоняет `site-core-lint`.
process.exit(runLangMarkerCheck(process.cwd()));
