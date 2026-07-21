#!/usr/bin/env node

import { runCssHexCheck } from './lib/check-css-hex.js';

process.exit(runCssHexCheck(process.cwd()));
