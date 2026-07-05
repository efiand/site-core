#!/usr/bin/env node

import { runUpgrade } from './lib/upgrade.js';

await runUpgrade(process.cwd());
