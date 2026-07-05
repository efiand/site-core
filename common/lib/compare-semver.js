/** @type {(left: string, right: string) => boolean} */
function isNewerVersion(left, right) {
	const leftParts = left.split('.').map(Number);
	const rightParts = right.split('.').map(Number);

	for (let index = 0; index < Math.max(leftParts.length, rightParts.length); index++) {
		const leftPart = leftParts[index] ?? 0;
		const rightPart = rightParts[index] ?? 0;

		if (leftPart !== rightPart) {
			return leftPart > rightPart;
		}
	}

	return false;
}

export { isNewerVersion };
