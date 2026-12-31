type ImageProcessorOptions = {
	projectRoot?: string;
	resolveOutputPath: (dir: string, outputName: string, ext: 'avif' | 'webp') => string;
	resolveVariants: (context: ResolveVariantsContext) => ImageVariant[] | Promise<ImageVariant[]>;
};

type ImageVariant = {
	outputName: string;
	transform: (source: import('sharp').Sharp) => import('sharp').Sharp;
};

type ResolveVariantsContext = {
	dir: string;
	name: string;
	source: import('sharp').Sharp;
};
