import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const coreRoot = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));

describe('Инструменты/build-vendors', () => {
	test('oxide skin и tinymce entry существуют в core', () => {
		assert.equal(fs.existsSync(path.join(coreRoot, 'client/css/vendors/oxide/skin.css')), true);
		assert.equal(fs.existsSync(path.join(coreRoot, 'client/vendors/tinymce.js')), true);
	});
});
