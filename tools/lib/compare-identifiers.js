/** Lexicographic by UTF-16 code unit (как Sort Lines в IDE), не localeCompare.
 * @param {string} left
 * @param {string} right
 */
function compareIdentifiers(left, right) {
	if (left < right) {
		return -1;
	}

	if (left > right) {
		return 1;
	}

	return 0;
}

/** @param {string[]} names */
function getExpectedAlphabeticalOrder(names) {
	return [...names].sort(compareIdentifiers);
}

export { compareIdentifiers, getExpectedAlphabeticalOrder };
