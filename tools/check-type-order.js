#!/usr/bin/env node

import { runTypeOrderCheck } from './lib/check-type-order.js';

runTypeOrderCheck(process.cwd());
