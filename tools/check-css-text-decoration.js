#!/usr/bin/env node

import { runCssTextDecorationCheck } from './lib/check-css-text-decoration.js';

process.exit(runCssTextDecorationCheck(process.cwd()));
