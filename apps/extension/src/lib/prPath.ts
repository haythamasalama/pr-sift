import type { PrRef } from './types'

const PR_PATH = /^\/([^/]+)\/([^/]+)\/pull\/(\d+)(?:\/([^/?#]+))?/

// GitHub's own editors under a pull request, where the review would sit on top of the tool the page is for.
const EDITOR_PAGES = new Set(['conflicts'])

/** The pull request a github.com path shows, or null off pull requests and on GitHub's conflict editor. */
export function prFromPath(pathname: string): PrRef | null {
  const m = PR_PATH.exec(pathname)
  if (!m || EDITOR_PAGES.has(m[4] ?? '')) return null
  return { owner: m[1]!, repo: m[2]!, number: Number(m[3]) }
}
