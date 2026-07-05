import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { resolveBinSpawn } from '../../tools/resolve-bin.js';
import { getRegistryPackageNames, isRegistryDependency } from '../../tools/upgrade.js';
import { buildBiomeSchemaUrl, replaceBiomeCoreSchema } from '../../tools/upgrade-biome-schema.js';
import {
	parseSiteCoreGitPin,
	replaceSiteCoreWorkflowPins,
	withSiteCoreTag,
} from '../../tools/upgrade-site-core-pin.js';

describe('Инструменты/upgrade', () => {
	test('isRegistryDependency пропускает git, github и file', () => {
		assert.equal(isRegistryDependency('git+https://github.com/efiand/site-core.git#1.0.1'), false);
		assert.equal(isRegistryDependency('github:efiand/site-core#1.1.3'), false);
		assert.equal(isRegistryDependency('file:../site-core'), false);
		assert.equal(isRegistryDependency('^1.0.1'), true);
		assert.equal(isRegistryDependency('latest'), true);
	});

	test('getRegistryPackageNames оставляет только registry-зависимости', () => {
		assert.deepEqual(
			getRegistryPackageNames({
				'@biomejs/biome': '^2.5.0',
				'site-core': 'git+https://github.com/efiand/site-core.git#1.0.1',
			}),
			['@biomejs/biome'],
		);
	});

	test('parseSiteCoreGitPin разбирает git+https pin', () => {
		assert.deepEqual(parseSiteCoreGitPin('git+https://github.com/efiand/site-core.git#1.0.2'), {
			owner: 'efiand',
			repo: 'site-core',
			tag: '1.0.2',
		});
	});

	test('parseSiteCoreGitPin разбирает github: shorthand pin', () => {
		assert.deepEqual(parseSiteCoreGitPin('github:efiand/site-core#1.1.3'), {
			owner: 'efiand',
			repo: 'site-core',
			tag: '1.1.3',
		});
	});

	test('resolveBinSpawn вызывает npm через npm-cli.js без shell', () => {
		const { command, args } = resolveBinSpawn('npm', ['install', 'foo@1'], '/tmp');

		assert.equal(command, process.execPath);
		assert.match(args[0], /npm-cli\.js$/u);
		assert.deepEqual(args.slice(1), ['install', 'foo@1']);
	});

	test('withSiteCoreTag подменяет git-тег в pin', () => {
		assert.equal(withSiteCoreTag('github:efiand/site-core#1.4.2', '1.4.3'), 'github:efiand/site-core#1.4.3');
		assert.equal(
			withSiteCoreTag('git+https://github.com/efiand/site-core.git#1.0.2', '1.1.0'),
			'git+https://github.com/efiand/site-core.git#1.1.0',
		);
	});

	test('replaceSiteCoreWorkflowPins обновляет reusable site-core workflows', () => {
		const source = [
			'uses: efiand/site-core/.github/workflows/host-ci.yml@1.0.2',
			'uses: efiand/site-core/.github/workflows/deploy-static-releases.yml@1.0.2',
		].join('\n');
		const { changed, content } = replaceSiteCoreWorkflowPins(source, '1.1.0');

		assert.equal(changed, true);
		assert.match(content, /@1\.1\.0/g);
	});

	test('buildBiomeSchemaUrl собирает URL schema Biome', () => {
		assert.equal(buildBiomeSchemaUrl('2.5.2'), 'https://biomejs.dev/schemas/2.5.2/schema.json');
	});

	test('replaceBiomeCoreSchema обновляет $schema при смене версии Biome', () => {
		const source = '{\n\t"$schema": "https://biomejs.dev/schemas/2.5.1/schema.json"\n}';
		const { changed, content } = replaceBiomeCoreSchema(source, '2.5.2');

		assert.equal(changed, true);
		assert.match(content, /2\.5\.2\/schema\.json/u);
	});

	test('replaceBiomeCoreSchema не меняет конфиг, если schema уже совпадает', () => {
		const source = '{\n\t"$schema": "https://biomejs.dev/schemas/2.5.2/schema.json"\n}';
		const { changed, content } = replaceBiomeCoreSchema(source, '2.5.2');

		assert.equal(changed, false);
		assert.equal(content, source);
	});

	test('replaceBiomeCoreSchema не меняет конфиг без $schema', () => {
		const source = '{\n\t"extends": ["./config/biome.core.json"]\n}';
		const { changed, content } = replaceBiomeCoreSchema(source, '2.5.2');

		assert.equal(changed, false);
		assert.equal(content, source);
	});
});
