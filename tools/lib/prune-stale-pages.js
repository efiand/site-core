/// <reference path="../../types/index.d.ts" />

import { readdirSync, rmdirSync, statSync, unlinkSync } from 'node:fs';
import path from 'node:path';

// Уборка устаревших артефактов статической сборки. Генератор пишет по одной странице на URL
// из `buildPages` (`…/index.html`), но никогда не удаляет то, что осталось от прежнего набора:
// после переименования сборника или смены слагов в `public/` висят страницы, которых нет в
// sitemap и которые nginx всё ещё отдаёт. Удаляются только `index.html` вне только что
// записанного множества; остальные имена (шрифты, картинки, манифесты, robots.txt) сборка не
// трогает — они не генерируются. Каталог, ставший пустым из-за удалённой страницы, снимается
// вместе с ним; пустые от рождения каталоги (например хранилище загрузки) не трогаются.

const GENERATED_PAGE_FILE = 'index.html';

/** @type {(dir: string, keptFiles: Set<string>) => PruneStalePagesResult} */
function pruneStalePages(dir, keptFiles) {
	const result = { directories: 0, files: 0 };

	/** @type {(current: string) => boolean} */
	function walk(current) {
		let removedAny = false;

		for (const entry of readdirSync(current, { withFileTypes: true })) {
			const fullPath = path.join(current, entry.name);

			if (entry.isDirectory()) {
				if (!walk(fullPath)) {
					continue;
				}

				if (readdirSync(fullPath).length === 0) {
					rmdirSync(fullPath);
					result.directories++;
					removedAny = true;
				}

				continue;
			}

			if (entry.name !== GENERATED_PAGE_FILE || keptFiles.has(fullPath)) {
				continue;
			}

			unlinkSync(fullPath);
			result.files++;
			removedAny = true;
		}

		return removedAny;
	}

	// Корень не удаляется: он нужен и следующей сборке.
	if (statSync(dir, { throwIfNoEntry: false })?.isDirectory()) {
		walk(dir);
	}

	return result;
}

export { pruneStalePages };
