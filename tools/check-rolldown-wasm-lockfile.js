#!/usr/bin/env node

import { runRolldownWasmLockfileCheck } from './lib/check-rolldown-wasm-lockfile.js';

process.exit(runRolldownWasmLockfileCheck(process.cwd()));
