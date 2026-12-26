#!/usr/bin/env node

import { runChangelogReleaseCheck } from './lib/check-changelog-release.js';

runChangelogReleaseCheck(process.cwd());
