#!/usr/bin/env node

import { runFunctionOrderCheck } from './lib/check-function-order.js';

runFunctionOrderCheck(process.cwd());
