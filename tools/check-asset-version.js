#!/usr/bin/env node

import { runAssetVersionCheck } from './lib/check-asset-version.js';

// Проверка судит правку рабочего дерева против HEAD издания: у ядра нет ни реестра `version`,
// ни его правок, и в `lint-static-check` она не входит. На хосте её прогоняет собственный спек
// через фабрику `#core/test-helpers/asset-version-tests.js`; этот CLI — для прогона по дереву
// вручную, в том числе по соседнему изданию: `node ./tools/check-asset-version.js [root]`.
process.exit(runAssetVersionCheck(process.argv[2] ?? process.cwd()));
