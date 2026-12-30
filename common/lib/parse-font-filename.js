/** @type {Record<string, number>} */
const WEIGHT_NAMES = {
	black: 900,
	bold: 700,
	book: 400,
	demibold: 600,
	extrabold: 800,
	extralight: 200,
	hairline: 100,
	heavy: 900,
	light: 300,
	medium: 500,
	normal: 400,
	regular: 400,
	semibold: 600,
	thin: 100,
	ultrabold: 800,
	ultralight: 200,
};

const CANONICAL_STEM_REGEXP = /^(.+)-(\d{3})(-italic)?$/;

/** @type {(slug: string) => string} */
function getFamilyNameFromSlug(slug) {
	return slug
		.split('-')
		.filter(Boolean)
		.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
		.join(' ');
}

/** @type {(filename: string) => { canonicalName: string; familyName: string; italic: boolean; weight: number } | null} */
function parseFontFilename(filename) {
	const stem = filename.replace(/\.woff2$/i, '');
	const parsed = parseFontStem(stem);

	if (!parsed) {
		return null;
	}

	const suffix = parsed.italic ? '-italic' : '';
	const canonicalName = `${parsed.familySlug}-${parsed.weight}${suffix}.woff2`;

	return {
		canonicalName,
		familyName: getFamilyNameFromSlug(parsed.familySlug),
		italic: parsed.italic,
		weight: parsed.weight,
	};
}

/** @type {(stem: string) => { familySlug: string; italic: boolean; weight: number } | null} */
function parseFontStem(stem) {
	const canonical = stem.match(CANONICAL_STEM_REGEXP);
	if (canonical) {
		return {
			familySlug: canonical[1],
			italic: Boolean(canonical[3]),
			weight: Number(canonical[2]),
		};
	}

	let italic = false;
	let base = stem.toLowerCase();

	if (base.endsWith('-italic')) {
		italic = true;
		base = base.slice(0, -'-italic'.length);
	} else if (base.endsWith('italic')) {
		italic = true;
		base = base.replace(/-?italic$/, '');
	}

	const numericMatch = base.match(/^(.+)-(\d{1,3})$/);
	if (numericMatch) {
		return {
			familySlug: numericMatch[1],
			italic,
			weight: Number(numericMatch[2]),
		};
	}

	const parts = base.split('-').filter(Boolean);
	if (parts.length >= 2) {
		const weightPart = parts.at(-1)?.replace(/[^a-z]/g, '') ?? '';
		const weight = WEIGHT_NAMES[weightPart];

		if (weight !== undefined) {
			return {
				familySlug: parts.slice(0, -1).join('-'),
				italic,
				weight,
			};
		}
	}

	const camelMatch = base.match(
		/^([a-z0-9]+?)(italic|regular|normal|medium|bold|thin|light|black|heavy|semibold|extrabold)$/,
	);
	if (camelMatch) {
		const weight = WEIGHT_NAMES[camelMatch[2].replace(/[^a-z]/g, '')];
		if (weight !== undefined) {
			return {
				familySlug: camelMatch[1].replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase(),
				italic: camelMatch[2].includes('italic') || italic,
				weight,
			};
		}
	}

	return null;
}

/** @type {(font: { canonicalName: string; familyName: string; italic: boolean; weight: number }) => string} */
function renderFontFace({ canonicalName, familyName, italic, weight }) {
	return /* css */ `@font-face {
	font-weight: ${weight};
	font-style: ${italic ? 'italic' : 'normal'};
	font-family: "${familyName}";
	font-display: swap;
	src: url("/fonts/${canonicalName}") format("woff2");
}
`;
}

export { getFamilyNameFromSlug, parseFontFilename, parseFontStem, renderFontFace };
