#!/usr/bin/env node

import { restoreLockfileBeforeNpmCi } from './lib/pre-npm-ci-restore-lockfile.js';

await restoreLockfileBeforeNpmCi();
