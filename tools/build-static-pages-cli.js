#!/usr/bin/env node

import { buildStaticPages } from './lib/build-static-pages.js';
import { loadCreateApp } from './lib/load-create-app.js';
import { ensureHostRuntimeDeps } from './lib/postinstall.js';

ensureHostRuntimeDeps(process.cwd());
const { closeApp, createApp } = await loadCreateApp();

await buildStaticPages({ closeApp, createApp });
