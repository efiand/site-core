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

declare function parseFontFilename(filename: string): ParsedFontFilename | null;
declare function parseFontStem(stem: string): ParsedFontStem | null;
declare function renderFontFace(font: ParsedFontFilename): string;
declare function slugToFamilyName(slug: string): string;

export { parseFontFilename, parseFontStem, renderFontFace, slugToFamilyName };
