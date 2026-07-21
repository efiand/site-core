/// <reference path="../../types/index.d.ts" />

const MS_PER_DAY = 86_400_000;

/** @type {(lastmod?: string) => Changefreq} */
function getChangefreq(lastmod) {
	if (!lastmod) {
		return undefined;
	}

	const daysAfterMod = Math.floor((Date.now() - new Date(lastmod).valueOf()) / MS_PER_DAY);

	if (daysAfterMod < 1) {
		return 'daily';
	}
	if (daysAfterMod < 7) {
		return 'weekly';
	}
	if (daysAfterMod < 30) {
		return 'monthly';
	}
	if (daysAfterMod < 365) {
		return 'yearly';
	}

	return undefined;
}

export { getChangefreq };
