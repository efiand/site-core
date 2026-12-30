/// <reference path="../../types/index.d.ts" />

const SITE_CORE_GITHUB_SHORTHAND_REGEXP = /^github:([^/#]+)\/([^/#]+)#([^/\s#]+)$/u;
const SITE_CORE_GIT_PIN_REGEXP =
	/^git\+(?:https|ssh):\/\/(?:git@)?github\.com\/([^/#]+)\/([^/#]+?)(?:\.git)?#([^/\s#]+)$/u;

/** @type {(specifier: string) => SiteCoreGitPin | null} */
function parseSiteCoreGitPin(specifier) {
	if (typeof specifier !== 'string') {
		return null;
	}

	const trimmed = specifier.trim();
	const match = trimmed.match(SITE_CORE_GIT_PIN_REGEXP) ?? trimmed.match(SITE_CORE_GITHUB_SHORTHAND_REGEXP);

	if (!match) {
		return null;
	}

	const [, owner, repo, tag] = match;

	return { owner, repo, tag };
}

export { parseSiteCoreGitPin };
