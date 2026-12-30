import type { PrRef, PullListRef } from './types'

const PR_PATH = /^\/([^/]+)\/([^/]+)\/pull\/(\d+)(?:\/([^/?#]+))?/

// GitHub's own editors under a pull request, where the review would sit on top of the tool the page is for.
const EDITOR_PAGES = new Set(['conflicts'])

/** The pull request a github.com path shows, or null off pull requests and on GitHub's conflict editor. */
export function prFromPath(pathname: string): PrRef | null {
  const m = PR_PATH.exec(pathname)
  if (!m || EDITOR_PAGES.has(m[4] ?? '')) return null
  return { owner: m[1]!, repo: m[2]!, number: Number(m[3]) }
}

const REPO_LIST = /^\/([^/]+)\/([^/]+)\/pulls(?:\/[^/]+)?\/?$/
const ALL_LIST = /^\/pulls(?:\/[^/]+)?\/?$/
// Pages of GitHub's own whose first part is not an account.
const NOT_OWNERS = new Set(['orgs', 'users', 'settings', 'topics', 'marketplace', 'sponsors'])

/** The pull request list a github.com path shows: one repository's, or github.com/pulls with every repository. */
export function pullListFromPath(pathname: string): PullListRef | null {
  if (ALL_LIST.test(pathname)) return { scope: 'all' }
  const m = REPO_LIST.exec(pathname)
  return m && !NOT_OWNERS.has(m[1]!) ? { scope: 'repo', owner: m[1]!, repo: m[2]! } : null
}

/** GitHub's list is filtered to closed or merged pull requests, which PR Sift's list of open ones would hide. */
export const asksForClosed = (search: string) => /\bis:(closed|merged)\b/i.test(new URLSearchParams(search).get('q') ?? '')
