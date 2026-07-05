#!/usr/bin/env node
import { ensureHostRuntimeDeps } from './lib/postinstall.js';

ensureHostRuntimeDeps(process.cwd());
