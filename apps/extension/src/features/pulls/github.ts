import type { CheckState, PullItem, PullState, ReviewDecision } from '@pr-sift/core'
import type { PullListRef } from '../../lib/types'
import { GhError, gh, hasToken, reason } from '../review/github'

export const PAGE_SIZE = 50
const MAX_PAGE = 100

const LIST_FIELDS = `
  number title url isDraft isCrossRepository updatedAt reviewDecision headRefName headRefOid baseRefName additions deletions
  viewerLatestReview { state }
  repository { name viewerPermission owner { login } }
  author { login avatarUrl(size: 40) }
  labels(first: 20) { nodes { name color } }
  comments { totalCount }`

// GitHub works these out for each pull request, which can take it seconds on a long list. They are asked for on their own,
// so the list shows without waiting for them.
const STATE_FIELDS = `url mergeable mergeStateStatus commits(last: 1) { nodes { commit { statusCheckRollup { state } } } }`

interface RawPull {
  number: number
  title: string
  url: string
  isDraft: boolean
  isCrossRepository: boolean
  updatedAt: string
  reviewDecision: ReviewDecision
  headRefName: string
  headRefOid: string
  baseRefName: string
  additions: number
  deletions: number
  viewerLatestReview: { state: string } | null
  repository: { name: string; viewerPermission: string | null; owner: { login: string } }
  author: { login: string; avatarUrl?: string } | null
  labels: { nodes: { name: string; color: string }[] } | null
  comments: { totalCount: number }
}

interface RawState {
  url: string
  mergeable: PullState['mergeable']
  mergeStateStatus: string
  commits: { nodes: { commit: { statusCheckRollup: { state: CheckState } | null } }[] }
}

interface Page<T> {
  // Items the token can't see come back as null, or as an empty object from a search.
  nodes: (T | null)[]
  pageInfo?: { hasNextPage: boolean; endCursor: string | null }
  totalCount?: number
  issueCount?: number
}

const PUSHERS = new Set(['ADMIN', 'MAINTAIN', 'WRITE'])
const LABELLERS = new Set([...PUSHERS, 'TRIAGE'])

const toPull = (raw: RawPull, waiting: boolean): PullItem => ({
  owner: raw.repository.owner.login,
  repo: raw.repository.name,
  number: raw.number,
  title: raw.title,
  url: raw.url,
  draft: raw.isDraft,
  updatedAt: raw.updatedAt,
  author: raw.author ?? undefined,
  branch: raw.headRefName,
  base: raw.baseRefName,
  headSha: raw.headRefOid,
  decision: raw.reviewDecision,
  labels: raw.labels?.nodes ?? [],
  comments: raw.comments.totalCount,
  additions: raw.additions,
  deletions: raw.deletions,
  myReview: raw.viewerLatestReview?.state,
  waiting,
  canPush: PUSHERS.has(raw.repository.viewerPermission ?? ''),
  canLabel: LABELLERS.has(raw.repository.viewerPermission ?? ''),
  sameRepo: !raw.isCrossRepository,
})

const present = <T extends { url: string }>(page: Page<T> | undefined): T[] => (page?.nodes ?? []).filter((n): n is T => !!n?.url)

async function graphql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const answer = await gh<{ data?: T; errors?: { message: string }[] }>('/graphql', 'POST', { query, variables })
  // GitHub answers with what it could read and lists the rest as errors, such as one organization that needs single sign-on.
  if (!answer.data) throw new GhError(answer.errors?.[0]?.message ?? 'GitHub sent an empty answer.', 200)
  return answer.data
}

const SEARCHES = {
  waiting: 'is:open is:pr review-requested:@me archived:false sort:updated-desc',
  mine: 'is:open is:pr author:@me archived:false sort:updated-desc',
}

const searchOf = (name: string, query: string, fields: string, first = PAGE_SIZE) =>
  `${name}: search(query: ${JSON.stringify(query)}, type: ISSUE, first: ${first}) { issueCount nodes { ... on PullRequest { ${fields} } } }`

const REPO_VARIABLES = '$owner: String!, $repo: String!, $first: Int!, $after: String'
const repoPage = (fields: string) =>
  `repository(owner: $owner, name: $repo) {
    pullRequests(states: OPEN, first: $first, after: $after, orderBy: { field: UPDATED_AT, direction: DESC }) {
      totalCount pageInfo { hasNextPage endCursor } nodes { ${fields} }
    }
  }`

export interface PullPage {
  me: string
  pulls: PullItem[]
  total: number
  /** Where the next page starts, when there is one. */
  next?: string
}

export interface PageRequest {
  first?: number
  after?: string
}

const pageVariables = ({ first = PAGE_SIZE, after }: PageRequest) => ({ first: Math.min(MAX_PAGE, first), after: after ?? null })

export async function loadPulls(list: PullListRef, page: PageRequest = {}): Promise<PullPage> {
  if (list.scope === 'all') {
    const data = await graphql<{ viewer: { login: string }; waiting: Page<RawPull>; mine: Page<RawPull> }>(
      `query { viewer { login } ${searchOf('waiting', SEARCHES.waiting, LIST_FIELDS)} ${searchOf('mine', SEARCHES.mine, LIST_FIELDS)} }`,
      {},
    )
    const waiting = present(data.waiting).map((raw) => toPull(raw, true))
    const seen = new Set(waiting.map((pull) => pull.url))
    const mine = present(data.mine).filter((raw) => !seen.has(raw.url))
    return {
      me: data.viewer.login,
      pulls: [...waiting, ...mine.map((raw) => toPull(raw, false))],
      total: (data.waiting.issueCount ?? 0) + (data.mine.issueCount ?? 0),
    }
  }
  // Asking GitHub which ones wait for you also covers reviews asked of your team.
  const asked = `repo:${list.owner}/${list.repo} ${SEARCHES.waiting}`
  const data = await graphql<{
    viewer: { login: string }
    repository: { pullRequests: Page<RawPull> } | null
    waiting?: Page<{ url: string }>
  }>(`query(${REPO_VARIABLES}) { viewer { login } ${repoPage(LIST_FIELDS)} ${searchOf('waiting', asked, 'url', MAX_PAGE)} }`, {
    owner: list.owner,
    repo: list.repo,
    ...pageVariables(page),
  })
  if (!data.repository) throw new GhError('Your token can’t see this repository. Use a classic token with the repo scope.', 403)
  const waiting = new Set(present(data.waiting).map((pull) => pull.url))
  const { nodes, totalCount, pageInfo } = data.repository.pullRequests
  return {
    me: data.viewer.login,
    pulls: present({ nodes }).map((raw) => toPull(raw, waiting.has(raw.url))),
    total: totalCount ?? nodes.length,
    next: pageInfo?.hasNextPage ? (pageInfo.endCursor ?? undefined) : undefined,
  }
}

/** How many the list holds, without the list. Missing when GitHub can't say, as for your own pull requests without a token. */
export async function countPulls(list: PullListRef): Promise<number | undefined> {
  const token = await hasToken()
  if (list.scope === 'all') {
    if (!token) return undefined
    const found = await graphql<{ waiting: Page<unknown>; mine: Page<unknown> }>(
      `query { ${searchOf('waiting', SEARCHES.waiting, 'url', 1)} ${searchOf('mine', SEARCHES.mine, 'url', 1)} }`,
      {},
    )
    return (found.waiting.issueCount ?? 0) + (found.mine.issueCount ?? 0)
  }
  const { owner, repo } = list
  if (!token) {
    const query = encodeURIComponent(`repo:${owner}/${repo} is:pr is:open`)
    return (await gh<{ total_count: number }>(`/search/issues?q=${query}&per_page=1`)).total_count
  }
  const found = await graphql<{ repository: { pullRequests: { totalCount: number } } | null }>(
    'query($owner: String!, $repo: String!) { repository(owner: $owner, name: $repo) { pullRequests(states: OPEN) { totalCount } } }',
    { owner, repo },
  )
  return found.repository?.pullRequests.totalCount
}

/** The checks and the merge state of the same pull requests, by address. */
export async function loadPullStates(list: PullListRef, page: PageRequest = {}): Promise<Map<string, PullState>> {
  const raw =
    list.scope === 'all'
      ? await graphql<{ waiting: Page<RawState>; mine: Page<RawState> }>(
          `query { ${searchOf('waiting', SEARCHES.waiting, STATE_FIELDS)} ${searchOf('mine', SEARCHES.mine, STATE_FIELDS)} }`,
          {},
        ).then((data) => [...present(data.waiting), ...present(data.mine)])
      : await graphql<{ repository: { pullRequests: Page<RawState> } | null }>(`query(${REPO_VARIABLES}) { ${repoPage(STATE_FIELDS)} }`, {
          owner: list.owner,
          repo: list.repo,
          ...pageVariables(page),
        }).then((data) => present(data.repository?.pullRequests))
  return new Map(
    raw.map((pull) => [
      pull.url,
      {
        checks: pull.commits.nodes[0]?.commit.statusCheckRollup?.state,
        mergeable: pull.mergeable,
        mergeState: pull.mergeStateStatus,
      },
    ]),
  )
}

/** What closing a pull request needs to know about it. */
export type ClosablePull = Pick<PullItem, 'url' | 'owner' | 'repo' | 'number' | 'title' | 'branch' | 'canPush' | 'sameRepo'>

/** Closes a pull request without merging it, and deletes its branch when asked. Returns why the branch stayed, if it did. */
export async function closePull(pull: ClosablePull, deleteBranch: boolean): Promise<string> {
  const repo = `/repos/${pull.owner}/${pull.repo}`
  await gh(`${repo}/pulls/${pull.number}`, 'PATCH', { state: 'closed' })
  if (!deleteBranch) return ''
  try {
    await gh(`${repo}/git/refs/heads/${pull.branch.split('/').map(encodeURIComponent).join('/')}`, 'DELETE')
    return ''
  } catch (e) {
    return `Closed, but the branch ${pull.branch} is still there. ${reason(e)}`
  }
}
