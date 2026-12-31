#!/usr/bin/env node

import { runExamplePinCheck } from './lib/check-example-pin.js';

// Пин эталона равен `"version"` ядра: оба поля двигаются одним релизным коммитом, равенство
// читается из дерева — без сети и без локальных тегов, которые отстают от origin.
process.exit(runExamplePinCheck(process.cwd()));
