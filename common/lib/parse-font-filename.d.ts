type ParsedFontFilename = {
	canonicalName: string;
	familyName: string;
	italic: boolean;
	weight: number;
};

type ParsedFontStem = {
	familySlug: string;
	italic: boolean;
	weight: number;
};

declare function getFamilyNameFromSlug(slug: string): string;
declare function parseFontFilename(filename: string): ParsedFontFilename | null;
declare function parseFontStem(stem: string): ParsedFontStem | null;
declare function renderFontFace(font: ParsedFontFilename): string;

export { getFamilyNameFromSlug, parseFontFilename, parseFontStem, renderFontFace };
