/// <reference path="../../types/index.d.ts" />

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';

// Список `npm run lint-static-check` и вызовы в `runLintStaticCheck` — два описания одного набора
// проверок: первое читает ядро (`npm run lint`, pre-commit, CI), второе читает издание через
// `site-core-lint`. Расхождение молча лишает издание гейта, который в ядре горит: `check-example-pin`
// попал в список и не попал в раннер.

const CHECK_STEP_REGEXP = /node \.\/tools\/(check-[\w-]+)\.js/gu;
const CLI_LIB_REGEXP = /from '\.\/lib\/(check-[\w-]+)\.js'/gu;
const RUNNER_GATE_REGEXP = /import \{ (run[A-Za-z]+) \} from '\.\/(check-[\w-]+)\.js'/gu;
const TOOLS_DIR = path.join(process.cwd(), 'tools');

/** @type {() => string[]} */
function readGateSteps() {
	const { scripts } = JSON.parse(readFileSync(path.join(process.cwd(), 'package.json'), 'utf8'));

	return [...String(scripts['lint-static-check']).matchAll(CHECK_STEP_REGEXP)].map((match) => match[1]);
}

/** @type {() => { lib: string, specifier: string }[]} */
function readRunnerGates() {
	const sources = readFileSync(path.join(TOOLS_DIR, 'lib', 'lint-static-check.js'), 'utf8');

	return [...sources.matchAll(RUNNER_GATE_REGEXP)].map(([, specifier, lib]) => ({ lib, specifier }));
}

/** @type {(step: string) => { libs: string[], specifier: string }} */
function readStepGate(step) {
	const sources = readFileSync(path.join(TOOLS_DIR, `${step}.js`), 'utf8');
	const libs = [...sources.matchAll(CLI_LIB_REGEXP)].map((match) => match[1]);
	const specifier = sources.match(/import \{ (run[A-Za-z]+) \}/u)?.[1] ?? '';

	return { libs, specifier };
}

describe('Инструменты/lint-static-check', () => {
	test('каждый гейт списка импортирован в раннере', () => {
		const runnerGates = readRunnerGates();

		for (const step of readGateSteps()) {
			const { libs, specifier } = readStepGate(step);
			const [lib] = libs;
			const gate = runnerGates.find((item) => item.lib === lib);

			assert.ok(specifier, `${step}: CLI-обёртка не называет экспорт run*Check`);
			assert.ok(
				gate?.specifier === specifier,
				`${step}: гейт ${lib} (${specifier}) не импортирован в tools/lib/lint-static-check.js`,
			);
		}
	});

	test('число гейтов списка равно числу гейтов раннера', () => {
		const stepLibs = readGateSteps().flatMap((step) => readStepGate(step).libs);
		const runnerLibs = readRunnerGates().map(({ lib }) => lib);

		assert.deepEqual([...stepLibs].sort(), [...runnerLibs].sort());
	});

	test('обёртка шага импортирует ровно один гейт-модуль', () => {
		for (const step of readGateSteps()) {
			const { libs } = readStepGate(step);

			assert.equal(libs.length, 1, `${step}: обёртка ссылается на ${libs.length} модулей (${libs.join(', ')})`);
		}
	});

	test('раннер вызывает каждый гейт на переданном дереве', () => {
		const sources = readFileSync(path.join(TOOLS_DIR, 'lib', 'lint-static-check.js'), 'utf8');

		for (const { specifier } of readRunnerGates()) {
			assert.match(sources, new RegExp(`${specifier}\\(cwd\\)`, 'u'), `${specifier} вызван без аргумента cwd`);
		}
	});
});
