/// <reference path="../../types/index.d.ts" />

const DASH_SIDE = 10;

/**
 * Базовая функция логирования
 *
 * @type {(log: (...data: unknown[]) => void, levelTitle: 'ERROR' | 'INFO' | 'WARN', ...args: unknown[]) => void}
 */
function executeLog(log, levelTitle, ...args) {
	const header = `[${levelTitle} | ${new Date().toISOString()}]`;
	const topLine = `${'─'.repeat(DASH_SIDE)} ${header} ${'─'.repeat(DASH_SIDE)}`;

	log(topLine);

	args.forEach((arg) => {
		if ((levelTitle === 'ERROR' || levelTitle === 'WARN') && arg instanceof Error) {
			log(arg.stack || arg.message);
		} else {
			log(arg);
		}
	});

	log('─'.repeat(topLine.length));
}

/** @type {Record<LogLevel, (...args: unknown[]) => void>} */
const log = {
	error: (...args) => executeLog(console.error, 'ERROR', ...args),
	info: (...args) => executeLog(console.info, 'INFO', ...args),
	warn: (...args) => executeLog(console.warn, 'WARN', ...args),
};

export { log };
