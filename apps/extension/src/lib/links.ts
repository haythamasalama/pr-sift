export const TOKENS_URL = 'https://github.com/settings/tokens'
// A classic token with the repo scope works for organization repositories without an approval step.
export const CREATE_TOKEN_URL = 'https://github.com/settings/tokens/new?description=PR%20Sift&scopes=repo'
export const GITHUB_STATUS_URL = 'https://www.githubstatus.com'
export const WEBSITE_URL = 'https://pr-sift.haythamasalama.me/'
/** A problem or an idea: GitHub asks which. */
export const FEEDBACK_URL = 'https://github.com/haythamasalama/pr-sift/issues/new/choose'
/** Added to a github.com address to open PR Sift there right away. */
export const OPEN_HASH = '#pr-sift'
// A public pull request to try PR Sift on. It has code, tests and docs to filter, and few enough files to open at once on any computer.
export const SAMPLE_PR_PAGE = 'https://github.com/haythamasalama/pr-sift/pull/96/files'
export const SAMPLE_PR_URL = `${SAMPLE_PR_PAGE}${OPEN_HASH}`
export const PULLS_PAGE = 'https://github.com/pulls'
export const PULLS_URL = `${PULLS_PAGE}${OPEN_HASH}`
