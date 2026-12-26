#!/usr/bin/env node

import { runTypographyCheck } from './lib/check-typography.js';

process.exit(runTypographyCheck(process.cwd(), { isWrite: process.argv.includes('--write') }));
