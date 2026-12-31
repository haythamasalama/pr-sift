import { codeFromPath, type CodePage } from '@pr-sift/core'
import { prFromPath, pullListFromPath } from '../../lib/prPath'
import { prKey, pullListKey, type PrRef, type PullListRef } from '../../lib/types'
import type { Place } from '../code/place'
import { repoKey, type RepoRef } from '../code/source'
import { encodePath } from '../review/pull'

/** A place in a repository's code. Without a `place`, it is wherever GitHub's own page points. */
export interface CodeSpot {
  page: CodePage
  ref?: string
  place?: Place
}

/** What one tab shows. A list without a `repo` is the one GitHub's own page shows: that repository's, or everyone's on github.com/pulls. */
export type View = { kind: 'code'; spot: CodeSpot } | { kind: 'pulls'; repo?: RepoRef } | { kind: 'review'; pr: PrRef }

export const tabKey = (view: View | null) => (!view ? '' : view.kind === 'review' ? `review:${prKey(view.pr)}` : view.kind)
export const sameRepo = (a: RepoRef | null, b: RepoRef | null) => repoKey(a) === repoKey(b)

/** One tab shows the list of all repositories and the list of one, so its key alone does not tell them apart. */
export const samePlace = (a: View | null, b: View | null) =>
  tabKey(a) === tabKey(b) && (a?.kind !== 'pulls' || b?.kind !== 'pulls' || sameRepo(a.repo ?? null, b.repo ?? null))

/** The page GitHub shows behind PR Sift. */
export interface Base {
  /** Two addresses with the same key are one page to PR Sift, such as two files of one repository. */
  key: string
  /** Missing on github.com/pulls, which lists every repository. */
  repo: RepoRef | null
  view: View
}

export function baseAt(pathname: string): Base | null {
  const pr = prFromPath(pathname)
  if (pr) return { key: prKey(pr), repo: { owner: pr.owner, repo: pr.repo }, view: { kind: 'review', pr } }
  const list = pullListFromPath(pathname)
  if (list) {
    const repo = list.scope === 'repo' ? { owner: list.owner, repo: list.repo } : null
    return { key: `list:${pullListKey(list)}`, repo, view: { kind: 'pulls' } }
  }
  const page = codeFromPath(pathname)
  if (page) return { key: `code:${repoKey(page)}`, repo: { owner: page.owner, repo: page.repo }, view: { kind: 'code', spot: { page } } }
  return null
}

export const listOf = (repo: RepoRef | null): PullListRef => (repo ? { scope: 'repo', ...repo } : { scope: 'all' })

function codeAddress({ page, ref, place }: CodeSpot): string {
  const repo = `/${page.owner}/${page.repo}`
  if (!ref || !place) return page.rest ? `${repo}/${page.kind === 'blob' ? 'blob' : 'tree'}/${encodePath(page.rest)}` : repo
  const at = place.line ? `#L${place.line}` : place.heading ? `#${place.heading}` : ''
  const path = place.path ? `/${encodePath(place.path)}` : ''
  return `${repo}/${place.kind === 'file' ? 'blob' : 'tree'}/${encodePath(ref)}${path}${at}`
}

/** GitHub's own address for what a tab shows, so it can be copied, shared and reloaded. */
export function addressOf(view: View, repo: RepoRef | null): string {
  if (view.kind === 'review') return `/${view.pr.owner}/${view.pr.repo}/pull/${view.pr.number}`
  if (view.kind === 'pulls') {
    const of = view.repo ?? repo
    return of ? `/${of.owner}/${of.repo}/pulls` : '/pulls'
  }
  return codeAddress(view.spot)
}
