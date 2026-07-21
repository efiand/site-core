type OgMarkupIssue = {
	message: string;
	property?: string;
	severity: OgMarkupIssueSeverity;
};

type OgMarkupIssueSeverity = 'error' | 'warning';

type OgMarkupReport = {
	issues: OgMarkupIssue[];
	valid: boolean;
};
