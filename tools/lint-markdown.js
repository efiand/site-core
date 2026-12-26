#!/usr/bin/env node

import { runMarkdownLint } from './lib/lint-markdown.js';

process.exit(await runMarkdownLint(process.cwd(), { isWrite: process.argv.includes('--write') }));
