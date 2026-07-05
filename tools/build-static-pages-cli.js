#!/usr/bin/env node

import { buildStaticPages } from './lib/build-static-pages.js';
import { loadCreateApp } from './lib/load-create-app.js';

const createApp = await loadCreateApp();

await buildStaticPages({ createApp });
