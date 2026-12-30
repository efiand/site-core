import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import { resolveBinSpawn } from '../../tools/lib/resolve-bin.js';
import { findForeignLockfiles, getRegistryPackageNames, isRegistryDependency } from '../../tools/lib/upgrade.js';
import { buildBiomeSchemaUrl, replaceBiomeCoreSchema } from '../../tools/lib/upgrade-biome-schema.js';
import { replaceSiteCoreTag, replaceSiteCoreWorkflowPins } from '../../tools/lib/upgrade-site-core-pin.js';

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

	test('findForeignLockfiles находит чужой lock рядом с package-lock.json', () => {
		const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-upgrade-'));

		try {
			for (const fileName of ['bun.lockb', 'package-lock.json', 'pnpm-lock.yaml', 'yarn.lock']) {
				fs.writeFileSync(path.join(tempRoot, fileName), '');
			}

			assert.deepEqual(findForeignLockfiles(tempRoot), ['bun.lockb', 'pnpm-lock.yaml', 'yarn.lock']);
		} finally {
			fs.rmSync(tempRoot, { force: true, recursive: true });
		}
	});

	test('findForeignLockfiles пуст для npm-дерева', () => {
		const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'site-core-upgrade-'));

		try {
			fs.writeFileSync(path.join(tempRoot, 'package-lock.json'), '');

			assert.deepEqual(findForeignLockfiles(tempRoot), []);
		} finally {
			fs.rmSync(tempRoot, { force: true, recursive: true });
		}
	});

	test('findForeignLockfiles пуст в корне site-core', () => {
		assert.deepEqual(findForeignLockfiles(process.cwd()), []);
	});

	test('resolveBinSpawn вызывает npm через npm-cli.js без shell', () => {
		const { command, args } = resolveBinSpawn('npm', ['install', 'foo@1'], '/tmp');

		assert.equal(command, process.execPath);
		assert.match(args[0], /npm-cli\.js$/u);
		assert.deepEqual(args.slice(1), ['install', 'foo@1']);
	});

	test('replaceSiteCoreTag подменяет git-тег в pin', () => {
		assert.equal(replaceSiteCoreTag('github:efiand/site-core#1.4.2', '1.4.3'), 'github:efiand/site-core#1.4.3');
		assert.equal(
			replaceSiteCoreTag('git+https://github.com/efiand/site-core.git#1.0.2', '1.1.0'),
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
