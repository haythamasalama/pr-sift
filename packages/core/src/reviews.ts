export type ReviewEvent = 'APPROVE' | 'REQUEST_CHANGES' | 'COMMENT'
export type ReviewVerdict = 'approved' | 'changes_requested'

export interface ReviewEntry {
  login: string
  state: string
  avatar?: string
  at?: string
  url?: string
}

/** Someone whose word on a pull request still stands. */
export interface Reviewer {
  login: string
  verdict: ReviewVerdict
  avatar?: string
  at?: string
  url?: string
}

export interface ReviewSummary {
  approvals: number
  changesRequested: number
  mine: ReviewVerdict | null
  /** Who gave each verdict, the newest first. */
  people: Reviewer[]
}

export function summarizeReviews(reviews: ReviewEntry[], viewer?: string): ReviewSummary {
  const latest = new Map<string, Reviewer>()
  for (const { login, state, avatar, at, url } of reviews) {
    const key = login.toLowerCase()
    const verdict = state === 'APPROVED' ? 'approved' : state === 'CHANGES_REQUESTED' ? 'changes_requested' : null
    if (verdict || state === 'DISMISSED') latest.delete(key)
    if (verdict) latest.set(key, { login, verdict, avatar, at, url })
  }
  const people = [...latest.values()].reverse()
  const count = (verdict: ReviewVerdict) => people.filter((person) => person.verdict === verdict).length
  return {
    approvals: count('approved'),
    changesRequested: count('changes_requested'),
    mine: (viewer && latest.get(viewer.toLowerCase())?.verdict) || null,
    people,
  }
}
