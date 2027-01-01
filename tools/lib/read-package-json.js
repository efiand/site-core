/// <reference path="../../types/index.d.ts" />

import { readFileSync } from 'node:fs';
import path from 'node:path';

const PACKAGE_FILE = 'package.json';

/** @type {(root: string) => PackageJson} */
function readPackageJson(root) {
	return JSON.parse(readFileSync(path.join(root, PACKAGE_FILE), 'utf8'));
}

export { PACKAGE_FILE, readPackageJson };
