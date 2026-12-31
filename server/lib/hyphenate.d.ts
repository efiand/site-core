type HyphenateRuOptions = {
	/** Регионы, из которых мягкие переносы вырезаются; регулярки обязаны быть с флагом `g`. */
	skipRegions?: RegExp[];
};

declare function hyphenateRu(text?: string, options?: HyphenateRuOptions): Promise<string>;
declare function stripSoftHyphens(html: string, regions?: RegExp[]): string;

export type { HyphenateRuOptions };
export { hyphenateRu, stripSoftHyphens };
