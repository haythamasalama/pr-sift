export const TOKENS_URL = 'https://github.com/settings/tokens'
// A classic token with the repo scope works for organization repositories without an approval step.
export const CREATE_TOKEN_URL = 'https://github.com/settings/tokens/new?description=PR%20Sift&scopes=repo'
export const GITHUB_STATUS_URL = 'https://www.githubstatus.com'
export const WEBSITE_URL = 'https://pr-sift.haythamasalama.me/'
/** Added to a github.com address to open PR Sift there right away. */
export const OPEN_HASH = '#pr-sift'
// A public pull request with a few hundred files, to try PR Sift on.
export const SAMPLE_PR_URL = `https://github.com/haythamasalama/pr-sift/pull/27/files${OPEN_HASH}`
export const PULLS_URL = `https://github.com/pulls${OPEN_HASH}`
