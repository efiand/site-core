#!/usr/bin/env node

import { runHostPostinstall } from './lib/postinstall.js';

runHostPostinstall(process.cwd());
