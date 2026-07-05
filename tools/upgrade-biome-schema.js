import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const BIOME_CORE_CONFIG = 'config/biome.core.json';
const BIOME_SCHEMA_PATTERN = /("\$schema"\s*:\s*")https:\/\/biomejs\.dev\/schemas\/[^"]+\/schema\.json(")/u;

/** @type {(version: string) => string} */
function buildBiomeSchemaUrl(version) {
	return `https://biomejs.dev/schemas/${version}/schema.json`;
}

/** @type {(content: string, version: string) => { changed: boolean, content: string }} */
function replaceBiomeCoreSchema(content, version) {
	const nextSchemaUrl = buildBiomeSchemaUrl(version);
	const nextContent = content.replace(BIOME_SCHEMA_PATTERN, `$1${nextSchemaUrl}$2`);

	return {
		changed: nextContent !== content,
		content: nextContent,
	};
}

/** @type {(cwd: string) => void} */
function syncBiomeCoreSchema(cwd) {
	const configPath = path.join(cwd, BIOME_CORE_CONFIG);

	if (!existsSync(configPath)) {
		return;
	}

	const biomePkgPath = path.join(cwd, 'node_modules', '@biomejs', 'biome', 'package.json');

	if (!existsSync(biomePkgPath)) {
		return;
	}

	const { version } = JSON.parse(readFileSync(biomePkgPath, 'utf8'));

	if (typeof version !== 'string' || !version) {
		return;
	}

	const content = readFileSync(configPath, 'utf8');
	const { changed, content: nextContent } = replaceBiomeCoreSchema(content, version);

	if (!changed) {
		return;
	}

	writeFileSync(configPath, nextContent);
	console.info(`config/biome.core.json: $schema → ${buildBiomeSchemaUrl(version)}`);
}

export { buildBiomeSchemaUrl, replaceBiomeCoreSchema, syncBiomeCoreSchema };
