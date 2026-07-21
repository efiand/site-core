#!/usr/bin/env node

import { readFile, readdir, unlink } from 'node:fs/promises';
import path from 'node:path';
import { log } from '#core/common/lib/log.js';

const args = process.argv.slice(2);
const srcIndex = args.indexOf('--src');
const dirIndex = args.indexOf('--dir');
const src = srcIndex >= 0 ? args[srcIndex + 1] : 'tmp/recipe';
const dir = dirIndex >= 0 ? args[dirIndex + 1] : 'recipe';

const imageModule = process.env.SITE_CORE_IMAGE_MODULE ?? '#server/lib/image.js';
const { processImage } = await import(imageModule);
const files = await readdir(src);

for (const filename of files) {
	if (!/\.(jpg|png|webp)$/i.test(filename)) {
		continue;
	}

	const filePath = path.join(src, filename);
	const file = await readFile(filePath);

	try {
		await processImage(file, filename.replace(/\.[^.]+$/, ''), dir);
		await unlink(filePath);
		log.info(`✅ ${filename}: процесс завершён успешно!`);
	} catch (error) {
		log.error(error);
	}
}
