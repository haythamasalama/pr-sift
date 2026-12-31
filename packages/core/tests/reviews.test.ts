import { describe, expect, it } from 'vitest'
import { summarizeReviews } from '../src/reviews'

describe('summarizeReviews', () => {
  it("counts each reviewer's latest verdict, as GitHub does", () => {
    const reviews = [
      { login: 'sam', state: 'CHANGES_REQUESTED' },
      { login: 'lee', state: 'APPROVED' },
      { login: 'sam', state: 'COMMENTED' },
      { login: 'sam', state: 'APPROVED' },
      { login: 'kim', state: 'CHANGES_REQUESTED' },
    ]
    expect(summarizeReviews(reviews, 'Sam')).toMatchObject({ approvals: 2, changesRequested: 1, mine: 'approved' })
  })

  it('forgets a dismissed review and ignores comments', () => {
    const reviews = [
      { login: 'lee', state: 'APPROVED' },
      { login: 'lee', state: 'DISMISSED' },
      { login: 'kim', state: 'COMMENTED' },
    ]
    expect(summarizeReviews(reviews, 'kim')).toEqual({ approvals: 0, changesRequested: 0, mine: null, people: [] })
  })

  it('has no verdict of its own without a viewer', () => {
    expect(summarizeReviews([{ login: 'lee', state: 'APPROVED' }]).mine).toBeNull()
  })

  it('names who stands behind each verdict, the newest first', () => {
    const reviews = [
      { login: 'sam', state: 'APPROVED', at: '2026-01-01T10:00:00Z', url: 'https://github.com/a/1' },
      { login: 'lee', state: 'APPROVED', at: '2026-01-02T10:00:00Z', url: 'https://github.com/a/2' },
      { login: 'kim', state: 'APPROVED', at: '2026-01-02T11:00:00Z' },
      { login: 'kim', state: 'CHANGES_REQUESTED', at: '2026-01-03T10:00:00Z' },
      { login: 'sam', state: 'COMMENTED', at: '2026-01-04T10:00:00Z' },
    ]
    expect(summarizeReviews(reviews).people).toMatchObject([
      { login: 'kim', verdict: 'changes_requested', at: '2026-01-03T10:00:00Z' },
      { login: 'lee', verdict: 'approved', url: 'https://github.com/a/2' },
      { login: 'sam', verdict: 'approved', at: '2026-01-01T10:00:00Z' },
    ])
  })
})
