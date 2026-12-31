#!/usr/bin/env node

import { runRegexpNamingCheck } from './lib/check-naming.js';

// Глагольная проверка имён в том же модуле в гейт не входит: её список собран под одно
// дерево. Суффикс `_REGEXP` описывает тип значения, поэтому правило общее для ядра и хостов.
process.exit(runRegexpNamingCheck(process.cwd()));
