import type { PullItem } from '@pr-sift/core'

interface Options {
  me?: string
  pageSize?: number
}

/** Answers the two list queries the way GitHub's GraphQL API does. Change `pulls` between requests to move time on. */
export function githubPulls(pulls: PullItem[], { me = 'octo-dev', pageSize = 100 }: Options = {}) {
  const github = {
    pulls,
    queries: [] as { state: boolean; variables: Record<string, unknown> }[],
    labels: [] as { name: string; color: string }[],
    refuse: undefined as undefined | { status: number; message: string },
    writes: [] as { path: string; method: string; body: unknown }[],
    fail: undefined as undefined | { list?: boolean; state?: boolean },
    respond(message: { type: string; [key: string]: unknown }) {
      if (message.type !== 'gh') return undefined
      if (!message.method && /\/labels\?/.test(String(message.path))) return { ok: true, status: 200, data: github.labels }
      if (message.path !== '/graphql') {
        if (github.refuse) return { ok: false, status: github.refuse.status, data: { message: github.refuse.message } }
        github.writes.push({ path: String(message.path), method: String(message.method ?? 'GET'), body: message.body })
        return { ok: true, status: 200, data: {} }
      }
      const { query, variables } = message.body as { query: string; variables: Record<string, unknown> }
      const state = query.includes('statusCheckRollup')
      github.queries.push({ state, variables })
      if (state ? github.fail?.state : github.fail?.list) return { ok: false, status: 502, data: { message: 'Bad gateway' } }
      const nodes = github.pulls.map((pull) => (state ? rawState(pull) : rawPull(pull)))
      const search = (test: (pull: PullItem) => boolean) => {
        const found = nodes.filter((_, i) => test(github.pulls[i]!))
        return { issueCount: found.length, nodes: found }
      }
      const waiting = search((pull) => pull.waiting)
      if (!variables.owner)
        return { ok: true, status: 200, data: { data: { viewer: { login: me }, waiting, mine: search((p) => p.author?.login === me) } } }
      const from = Number(variables.after ?? 0)
      const to = from + Math.min(pageSize, Number(variables.first))
      const pageInfo = { hasNextPage: to < nodes.length, endCursor: String(to) }
      const pullRequests = { totalCount: nodes.length, nodes: nodes.slice(from, to), pageInfo }
      return { ok: true, status: 200, data: { data: { viewer: { login: me }, repository: { pullRequests }, waiting } } }
    },
  }
  return github
}

const rawPull = (pull: PullItem) => ({
  number: pull.number,
  title: pull.title,
  url: pull.url,
  isDraft: pull.draft,
  isCrossRepository: !pull.sameRepo,
  updatedAt: pull.updatedAt,
  reviewDecision: pull.decision,
  headRefName: pull.branch,
  headRefOid: pull.headSha,
  baseRefName: pull.base,
  additions: pull.additions,
  deletions: pull.deletions,
  viewerLatestReview: pull.myReview ? { state: pull.myReview } : null,
  repository: { name: pull.repo, viewerPermission: pull.canPush ? 'WRITE' : 'READ', owner: { login: pull.owner } },
  author: pull.author ?? null,
  labels: { nodes: pull.labels },
  comments: { totalCount: pull.comments },
})

const rawState = (pull: PullItem) => ({
  url: pull.url,
  mergeable: pull.state?.mergeable,
  mergeStateStatus: pull.state?.mergeState,
  commits: { nodes: [{ commit: { statusCheckRollup: pull.state?.checks ? { state: pull.state.checks } : null } }] },
})
