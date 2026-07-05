/// <reference path="../../types/index.d.ts" />

const SITE_CORE_GIT_PIN = /^git\+(?:https|ssh):\/\/(?:git@)?github\.com\/([^/#]+)\/([^/#]+?)(?:\.git)?#([^/\s#]+)$/u;
const SITE_CORE_GITHUB_SHORTHAND = /^github:([^/#]+)\/([^/#]+)#([^/\s#]+)$/u;

/** @type {(specifier: string) => SiteCoreGitPin | null} */
function parseSiteCoreGitPin(specifier) {
	if (typeof specifier !== 'string') {
		return null;
	}

	const trimmed = specifier.trim();
	const match = trimmed.match(SITE_CORE_GIT_PIN) ?? trimmed.match(SITE_CORE_GITHUB_SHORTHAND);

	if (!match) {
		return null;
	}

	const [, owner, repo, tag] = match;

	return { owner, repo, tag };
}

export { parseSiteCoreGitPin };
