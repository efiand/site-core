/// <reference path="../../types/index.d.ts" />

/** @type {(outputName: string, region: { height: number; left: number; top: number; width: number }) => ImageVariant} */
function extractVariant(outputName, region) {
	return {
		outputName,
		transform: (source) => source.clone().resize(region.width).extract(region),
	};
}

/** @type {(outputName: string, width: number) => ImageVariant} */
function resizeVariant(outputName, width) {
	return {
		outputName,
		transform: (source) => source.clone().resize(width),
	};
}

export { extractVariant, resizeVariant };
