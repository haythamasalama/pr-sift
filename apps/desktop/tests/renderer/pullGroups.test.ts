import { describe, expect, it } from 'vitest'
import { groupPulls, pullStatus } from '../../src/renderer/pulls/view'

const pr = (owner: string, repo: string, login: string) => ({ owner, repo, author: { login } })
const list = [pr('globex', 'backend', 'ali'), pr('acme', 'shop', 'sara'), pr('globex', 'business', 'ali'), pr('Globex', 'backend', 'omar')]

describe('groupPulls', () => {
  it('keeps one group when not grouping', () => {
    expect(groupPulls(list, 'none').map((g) => g.items.length)).toEqual([4])
  })
  it('groups by owner, biggest first, without caring about case', () => {
    expect(groupPulls(list, 'owner').map((g) => [g.name, g.items.length])).toEqual([
      ['globex', 3],
      ['acme', 1],
    ])
  })
  it('groups by repository, then A to Z among equals', () => {
    expect(groupPulls(list, 'repo').map((g) => g.name)).toEqual(['globex/backend', 'acme/shop', 'globex/business'])
  })
  it('groups by author', () => {
    expect(groupPulls(list, 'author').map((g) => g.name)).toEqual(['ali', 'omar', 'sara'])
  })
})

describe('group by status', () => {
  const at = (number: number, facts: Partial<Parameters<typeof pullStatus>[0]>) => ({ owner: 'acme', repo: 'shop', number, ...facts })
  const pulls = [
    at(1, { decision: 'APPROVED' }),
    at(2, { draft: true, decision: 'CHANGES_REQUESTED' }),
    at(3, { decision: 'REVIEW_REQUIRED' }),
    at(4, { decision: 'APPROVED', mergeable: 'CONFLICTING' }),
    at(5, { decision: 'REVIEW_REQUIRED', checks: 'FAILURE' }),
    at(6, { decision: 'CHANGES_REQUESTED' }),
    at(7, { decision: null }),
    at(8, { decision: null, myReview: 'APPROVED' }),
  ]
  it('puts each pull request where it stands, draft first, then what needs work', () => {
    expect(pulls.map((p) => pullStatus(p))).toEqual(['approved', 'draft', 'review', 'work', 'work', 'work', 'review', 'approved'])
  })
  it('always runs Needs review, Approved, Needs work, Draft, and skips empty groups', () => {
    expect(groupPulls(pulls, 'status').map((g) => [g.name, g.items.map((p) => p.number)])).toEqual([
      ['Needs review', [3, 7]],
      ['Approved', [1, 8]],
      ['Needs work', [4, 5, 6]],
      ['Draft', [2]],
    ])
    expect(groupPulls([at(9, { draft: true }), at(10, { decision: 'APPROVED' })], 'status').map((g) => g.name)).toEqual([
      'Approved',
      'Draft',
    ])
  })
})
