#!/usr/bin/env node

import { preNpmCiRestoreLockfile } from './lib/pre-npm-ci-restore-lockfile.js';

await preNpmCiRestoreLockfile();
