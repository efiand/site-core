/// <reference path="../types/index.d.ts" />

import assert from 'node:assert/strict';

/**
 * Нарушений нет — если есть, они печатаются списком прямо в сообщении assert, чтобы в CI
 * было видно файл и строку, а не только «массив не пуст».
 * @param {LintViolation[]} violations @param {string} message @returns {void} */
function assertNoLintViolations(violations, message) {
	const found = formatLintViolations(violations);

	assert.deepEqual(found, [], `${message}: ${found.join('; ')}`);
}

/**
 * Нарушение в строку отчёта: `file:line — имя (что не так)`. Поля `name` и `rule` есть не во
 * всех проверках — на месте имени оказывается то, что у нарушения есть.
 * @param {LintViolation[]} violations @returns {string[]} */
function formatLintViolations(violations) {
	return violations.map(
		({ detail, file, line, name, rule }) => `${file}:${line} — ${name || rule || 'нарушение'} (${detail})`,
	);
}

export { assertNoLintViolations, formatLintViolations };
