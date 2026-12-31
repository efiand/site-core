import { execFileSync } from 'node:child_process';

/**
 * `git` как средство проверки: stdout или `null`, когда команда не удалась.
 *
 * stderr глушится намеренно: для издания штатны случаи, когда git пишет `fatal: path … does
 * not exist` (файла нет в выпуске) или `fatal: No names found` (отметки выпуска нет вовсе), —
 * проверка на таком дереве молчит, а не печатает в отчёт линтера.
 * @param {string} cwd @param {string[]} gitArgs @returns {string | null} */
function runGit(cwd, gitArgs) {
	try {
		return execFileSync('git', gitArgs, {
			cwd,
			encoding: 'utf8',
			maxBuffer: 8 * 1024 * 1024,
			stdio: ['ignore', 'pipe', 'ignore'],
		});
	} catch {
		return null;
	}
}

export { runGit };
