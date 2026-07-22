import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { isYandexDiskConfigured, upload } from '#core/server/lib/yandex-disk.js';

sharp.cache(false);
sharp.concurrency(1);

const AVIF_OPTIONS = { chromaSubsampling: '4:2:0', effort: 8, quality: 50 };
const WEBP_OPTIONS = { chromaSubsampling: '4:2:0', effort: 4, quality: 75 };

/** @type {(options: ImageProcessorOptions) => (rawImage: import('sharp').SharpInput, name: string, dir?: string) => Promise<void>} */
function createImageProcessor({ projectRoot = process.cwd(), resolveOutputPath, resolveVariants }) {
	return async function processImage(rawImage, name, dir = '') {
		const source = sharp(rawImage);
		const variants = await resolveVariants({ dir, name, source });
		/** @type {Promise<void>[]} */
		const tasks = [];

		for (const { outputName, transform } of variants) {
			const image = transform(source);

			/** @type {[ext: 'avif' | 'webp', options: object, encode: (img: import('sharp').Sharp) => Promise<Buffer>][]} */
			const encodings = [
				['webp', WEBP_OPTIONS, (img) => img.clone().webp(WEBP_OPTIONS).toBuffer()],
				['avif', AVIF_OPTIONS, (img) => img.avif(AVIF_OPTIONS).toBuffer()],
			];

			for (const [ext, , encode] of encodings) {
				tasks.push(
					(async () => {
						const relativePath = resolveOutputPath(dir, outputName, ext);
						const buffer = await encode(image);
						const absolutePath = path.join(projectRoot, relativePath);
						await mkdir(path.dirname(absolutePath), { recursive: true });
						await writeFile(absolutePath, buffer);

						if (isYandexDiskConfigured()) {
							await upload(relativePath, buffer);
						}
					})(),
				);
			}
		}

		await Promise.all(tasks);
	};
}

export { createImageProcessor };
