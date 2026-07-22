#!/usr/bin/env node

import { runConstOrderCheck } from './lib/check-const-order.js';

runConstOrderCheck(process.cwd());
