#!/usr/bin/env node

import { runTypeCheck } from './lib/type-check.js';

runTypeCheck(process.cwd());
