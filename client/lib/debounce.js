const DEFAULT_TIMER_DELAY = 500;

/** @type {(callback: (...args: unknown[]) => void, timeoutDelay?: number) => (...args: unknown[]) => void} */
function debounce(callback, timeoutDelay = DEFAULT_TIMER_DELAY) {
	/** @type {ReturnType<typeof setTimeout>} */
	let timeoutId;

	return (...rest) => {
		clearTimeout(timeoutId);
		timeoutId = setTimeout(() => callback(...rest), timeoutDelay);
	};
}

export { debounce };
