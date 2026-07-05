#!/usr/bin/env node
import { ensureHostRuntimeDeps } from './postinstall.js';

ensureHostRuntimeDeps(process.cwd());
