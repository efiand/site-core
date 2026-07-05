declare function buildBiomeSchemaUrl(version: string): string;
declare function replaceBiomeCoreSchema(content: string, version: string): { changed: boolean; content: string };
declare function syncBiomeCoreSchema(cwd: string): void;

export { buildBiomeSchemaUrl, replaceBiomeCoreSchema, syncBiomeCoreSchema };
