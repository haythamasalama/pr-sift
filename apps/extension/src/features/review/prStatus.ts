import { prState, summarizeChecks, type ChecksSummary, type PrState, type ReviewDecision } from '@pr-sift/core'
import { gh, reason } from './github'
import type { PrRef } from '../../lib/types'

/** What GitHub says about a pull request's state, its merge and its checks, for the review header. */
export interface StatusData {
  state?: PrState
  mergeableState?: string
  headSha: string
  headRef?: string
  /** The branch is in this repository, not in a fork. */
  sameRepo?: boolean
  nodeId?: string
  checks: ChecksSummary | null
  autoMerge: { method: string; by?: string } | null
  merged?: { by?: string; at?: string }
  closedAt?: string
  archived?: boolean
  canPush?: boolean
  headDeletable: boolean
  /** Who was asked for a review and hasn't given one yet, and how many teams. */
  requested: { people: string[]; teams: number; yourTeam: boolean }
  decision?: ReviewDecision
  queue: { position?: number } | null
}

interface ApiPull {
  node_id?: string
  state?: string
  draft?: boolean
  merged?: boolean
  merged_at?: string | null
  merged_by?: { login?: string } | null
  closed_at?: string | null
  mergeable_state?: string
  auto_merge?: { merge_method?: string; enabled_by?: { login?: string } | null } | null
  head: { sha: string; ref?: string; repo?: { full_name?: string } | null }
  base?: { repo?: { full_name?: string } | null }
  requested_reviewers?: ({ login?: string } | null)[]
  requested_teams?: unknown[]
}

/** What only GraphQL says: what the branch rules make of the reviews, and the merge queue. */
interface ApiReviewState {
  reviewDecision: ReviewDecision
  isInMergeQueue: boolean
  mergeQueueEntry: { position: number } | null
  viewerLatestReviewRequest: { id: string } | null
}

interface ApiRepo {
  archived?: boolean
  permissions?: { push?: boolean }
}

const repoCache = new Map<string, Promise<ApiRepo | null>>()

function fetchRepo(pr: PrRef): Promise<ApiRepo | null> {
  const key = `${pr.owner}/${pr.repo}`.toLowerCase()
  let pending = repoCache.get(key)
  if (!pending) {
    pending = gh<ApiRepo>(`/repos/${pr.owner}/${pr.repo}`).catch(() => {
      repoCache.delete(key)
      return null
    })
    repoCache.set(key, pending)
  }
  return pending
}

async function fetchChecks(pr: PrRef, sha: string): Promise<ChecksSummary | null> {
  const base = `/repos/${pr.owner}/${pr.repo}/commits/${sha}`
  const [runs, combined] = await Promise.all([
    gh<{ check_runs: { name: string; status: string; conclusion: string | null }[] }>(`${base}/check-runs?per_page=100`).catch(() => null),
    gh<{ statuses: { context: string; state: string }[] }>(`${base}/status?per_page=100`).catch(() => null),
  ])
  if (!runs && !combined) return null
  return summarizeChecks(runs?.check_runs ?? [], combined?.statuses ?? [])
}

async function branchExists(pr: PrRef, ref: string): Promise<boolean> {
  try {
    await gh(`/repos/${pr.owner}/${pr.repo}/branches/${encodeURIComponent(ref)}`)
    return true
  } catch {
    return false
  }
}

const REVIEW_STATE = `query($owner: String!, $repo: String!, $number: Int!) {
  repository(owner: $owner, name: $repo) {
    pullRequest(number: $number) { reviewDecision isInMergeQueue mergeQueueEntry { position } viewerLatestReviewRequest { id } }
  }
}`

/** Null when the token can't ask it. The review then goes by what the rest of GitHub's answers say. */
async function fetchReviewState(pr: PrRef): Promise<ApiReviewState | null> {
  try {
    const res = await gh<{ data?: { repository?: { pullRequest?: ApiReviewState | null } | null } }>('/graphql', 'POST', {
      query: REVIEW_STATE,
      variables: { owner: pr.owner, repo: pr.repo, number: pr.number },
    })
    return res.data?.repository?.pullRequest ?? null
  } catch {
    return null
  }
}

export async function fetchStatus(pr: PrRef): Promise<StatusData> {
  const [pull, repo] = await Promise.all([gh<ApiPull>(`/repos/${pr.owner}/${pr.repo}/pulls/${pr.number}`), fetchRepo(pr)])
  const state = prState(pull.state, { merged: pull.merged, draft: pull.draft })
  const sameRepo = !!pull.head.repo?.full_name && pull.head.repo.full_name === pull.base?.repo?.full_name
  const done = state === 'merged' || state === 'closed'
  const [checks, reviews, headDeletable] = await Promise.all([
    done ? null : fetchChecks(pr, pull.head.sha),
    done ? null : fetchReviewState(pr),
    state === 'merged' && sameRepo && pull.head.ref ? branchExists(pr, pull.head.ref) : false,
  ])
  return {
    state,
    mergeableState: pull.mergeable_state,
    headSha: pull.head.sha,
    headRef: pull.head.ref,
    sameRepo,
    nodeId: pull.node_id,
    checks,
    autoMerge: pull.auto_merge ? { method: pull.auto_merge.merge_method ?? 'merge', by: pull.auto_merge.enabled_by?.login } : null,
    merged: pull.merged ? { by: pull.merged_by?.login, at: pull.merged_at ?? undefined } : undefined,
    closedAt: pull.closed_at ?? undefined,
    archived: repo?.archived,
    canPush: repo?.permissions?.push,
    headDeletable,
    requested: {
      people: (pull.requested_reviewers ?? []).flatMap((user) => user?.login ?? []),
      teams: pull.requested_teams?.length ?? 0,
      yourTeam: !!pull.requested_teams?.length && !!reviews?.viewerLatestReviewRequest,
    },
    decision: reviews?.reviewDecision,
    queue: reviews?.isInMergeQueue ? { position: reviews.mergeQueueEntry?.position } : null,
  }
}

export type StatusActionResult = { ok: true } | { ok: false; message: string }

const failed = (e: unknown): StatusActionResult => ({
  ok: false,
  message: reason(e),
})

export async function updateBranch(pr: PrRef, headSha: string): Promise<StatusActionResult> {
  try {
    await gh(`/repos/${pr.owner}/${pr.repo}/pulls/${pr.number}/update-branch`, 'PUT', { expected_head_sha: headSha })
    return { ok: true }
  } catch (e) {
    return failed(e)
  }
}

export async function reopen(pr: PrRef): Promise<StatusActionResult> {
  try {
    await gh(`/repos/${pr.owner}/${pr.repo}/pulls/${pr.number}`, 'PATCH', { state: 'open' })
    return { ok: true }
  } catch (e) {
    return failed(e)
  }
}

export async function deleteBranch(pr: PrRef, ref: string): Promise<StatusActionResult> {
  try {
    await gh(`/repos/${pr.owner}/${pr.repo}/git/refs/heads/${ref.split('/').map(encodeURIComponent).join('/')}`, 'DELETE')
    return { ok: true }
  } catch (e) {
    return failed(e)
  }
}

async function graphql(query: string, nodeId: string): Promise<StatusActionResult> {
  try {
    const res = await gh<{ errors?: { message: string }[] }>('/graphql', 'POST', { query, variables: { id: nodeId } })
    return res.errors?.length ? { ok: false, message: res.errors[0]!.message } : { ok: true }
  } catch (e) {
    return failed(e)
  }
}

export const markReady = (nodeId: string) =>
  graphql('mutation($id: ID!) { markPullRequestReadyForReview(input: { pullRequestId: $id }) { clientMutationId } }', nodeId)

export const disableAutoMerge = (nodeId: string) =>
  graphql('mutation($id: ID!) { disablePullRequestAutoMerge(input: { pullRequestId: $id }) { clientMutationId } }', nodeId)
