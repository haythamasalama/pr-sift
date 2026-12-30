import { describe, expect, it } from 'vitest'
import {
  NO_PULL_FILTERS,
  canActOnPull,
  canApprovePull,
  canMergeNow,
  checksPill,
  filterPulls,
  groupPulls,
  pickPullFilter,
  pullFilterChoices,
  pullSections,
  pullStatus,
  reviewPick,
  reviewPill,
  withMyReview,
  type PullItem,
  type PullQuery,
} from '../src'
import { pullItem as pull } from '../src/testing'

const numbers = (list: PullItem[]) => list.map((p) => p.number)

describe('pullStatus', () => {
  it.each<[string, Partial<PullItem>]>([
    ['approved', { decision: 'APPROVED' }],
    ['draft', { draft: true, decision: 'CHANGES_REQUESTED' }],
    ['review', { decision: 'REVIEW_REQUIRED' }],
    ['work', { decision: 'APPROVED', state: { mergeable: 'CONFLICTING' } }],
    ['work', { state: { checks: 'FAILURE' } }],
    ['work', { decision: 'CHANGES_REQUESTED' }],
    ['review', { decision: null }],
    ['approved', { decision: null, myReview: 'APPROVED' }],
    ['review', { decision: 'REVIEW_REQUIRED', myReview: 'APPROVED' }],
  ])('is %s for %o', (status, facts) => {
    expect(pullStatus(pull(1, facts))).toBe(status)
  })
})

describe('groupPulls', () => {
  const list = [
    pull(1, { owner: 'globex', repo: 'portal', author: { login: 'ali' } }),
    pull(2, { author: { login: 'sara' } }),
    pull(3, { owner: 'Globex', repo: 'Portal', author: undefined }),
    pull(4, { owner: 'globex', repo: 'api', author: { login: 'Ali' } }),
  ]
  const named = (how: Parameters<typeof groupPulls>[1]) => groupPulls(list, how).map((g) => [g.name, numbers(g.items)])

  it('keeps one group without grouping', () => expect(named('none')).toEqual([['', [1, 2, 3, 4]]]))
  it('puts the biggest group first, whatever the letter case', () =>
    expect(named('owner')).toEqual([
      ['globex', [1, 3, 4]],
      ['acme', [2]],
    ]))
  it('orders equal groups from A to Z', () =>
    expect(named('repo')).toEqual([
      ['globex/portal', [1, 3]],
      ['acme/shop', [2]],
      ['globex/api', [4]],
    ]))
  it('groups a deleted account as ghost', () =>
    expect(named('author')).toEqual([
      ['ali', [1, 4]],
      ['ghost', [3]],
      ['sara', [2]],
    ]))
  it('keeps the status groups in a fixed order and skips empty ones', () => {
    const mixed = [pull(1, { draft: true }), pull(2, { decision: 'APPROVED' }), pull(3), pull(4)]
    expect(groupPulls(mixed, 'status').map((g) => [g.name, numbers(g.items)])).toEqual([
      ['Needs review', [3, 4]],
      ['Approved', [2]],
      ['Draft', [1]],
    ])
  })
})

describe('filterPulls', () => {
  const list = [
    pull(1, { title: 'Cart drawer', labels: [{ name: 'feature', color: 'fff' }] }),
    pull(2, { title: 'Coupon', author: { login: 'Octo' }, labels: [{ name: 'bug', color: 'fff' }], state: { checks: 'FAILURE' } }),
    pull(3, { draft: true, state: { checks: 'PENDING' } }),
    pull(4, { decision: 'APPROVED', labels: [{ name: 'bug', color: 'fff' }], state: {} }),
  ]
  const run = (query: Partial<PullQuery>) =>
    numbers(filterPulls(list, { text: '', show: 'all', filters: NO_PULL_FILTERS, me: 'octo', ...query }))

  it('finds every word in the title, branch, author, number or labels', () => {
    expect(run({ text: ' drawer CART ' })).toEqual([1])
    expect(run({ text: '#2' })).toEqual([2])
    expect(run({ text: 'feat/3' })).toEqual([3])
    expect(run({ text: 'octo bug' })).toEqual([2])
    expect(run({ text: 'cart coupon' })).toEqual([])
  })
  it('shows what needs review, yours and drafts', () => {
    expect(run({ show: 'review' })).toEqual([1, 2])
    expect(run({ show: 'mine' })).toEqual([2])
    expect(run({ show: 'drafts' })).toEqual([3])
  })
  it('matches any choice of one kind and all kinds together', () => {
    expect(run({ filters: { ...NO_PULL_FILTERS, label: ['bug', 'feature'] } })).toEqual([1, 2, 4])
    expect(run({ filters: { ...NO_PULL_FILTERS, label: ['bug'], checks: ['failed'] } })).toEqual([2])
    expect(run({ filters: { ...NO_PULL_FILTERS, checks: ['running', 'none'] } })).toEqual([3, 4])
    expect(run({ filters: { ...NO_PULL_FILTERS, author: ['octo'], review: ['needs'] } })).toEqual([2])
  })
  it('counts the choices, most used first', () => {
    const { authors, labels } = pullFilterChoices(list)
    expect(authors.map((a) => [a.login, a.count])).toEqual([
      ['samchen', 3],
      ['Octo', 1],
    ])
    expect(labels.map((l) => [l.name, l.count])).toEqual([
      ['bug', 2],
      ['feature', 1],
    ])
  })
})

describe('filters clicked on a row', () => {
  it('shows only that value, and everything when it is clicked again', () => {
    const bug = { kind: 'label', value: 'bug' } as const
    const filters = { ...NO_PULL_FILTERS, author: ['samchen'], label: ['feature', 'bug'] }
    const picked = pickPullFilter(filters, bug)
    expect(picked).toEqual({ ...NO_PULL_FILTERS, author: ['samchen'], label: ['bug'] })
    expect(pickPullFilter(picked, bug).label).toEqual([])
  })

  it('picks a filter that keeps the row whose status was clicked', () => {
    const me = 'samchen'
    const rows = [
      pull(1, { draft: true }),
      pull(2, { author: { login: me }, state: { checks: 'FAILURE' } }),
      pull(3, { author: { login: me }, state: { mergeable: 'CONFLICTING' } }),
      pull(4, { decision: 'APPROVED' }),
      pull(5, { waiting: true }),
    ]
    for (const row of rows) {
      const filters = pickPullFilter(NO_PULL_FILTERS, reviewPick(row, me))
      expect(numbers(filterPulls(rows, { text: '', show: 'all', filters, me }))).toContain(row.number)
    }
    expect(reviewPick(rows[2]!, me)).toEqual({ kind: 'review', value: 'conflicts' })
  })
})

describe('your review', () => {
  it('stays where it is in the list after you approve it', () => {
    const list = [pull(1, { waiting: true, decision: null }), pull(2)]
    const after = [withMyReview(list[0]!, 'APPROVED'), list[1]!]
    expect(pullSections(after, 'repo').map((s) => [s.title, numbers(s.pulls)])).toEqual([
      ['Waiting for you', [1]],
      ['Other open', [2]],
    ])
    expect(reviewPill(after[0]!).text).toBe('Approved')
  })
  it('does not call it approved while the repository still requires more reviews', () => {
    expect(reviewPill(withMyReview(pull(1, { waiting: true }), 'APPROVED')).text).toBe('Needs review')
  })
  it('leaves a comment without a verdict', () => {
    const before = pull(1, { waiting: true })
    expect(withMyReview(before, 'COMMENTED')).toBe(before)
  })
  it('names one plain section when nothing waits for you', () => {
    expect(pullSections([pull(1)], 'repo')[0]!.title).toBe('Open')
    expect(pullSections([pull(1)], 'all')[0]!.title).toBe('Yours')
  })
})

describe('pills', () => {
  it('say what your own pull request needs', () => {
    const own = (facts: Partial<PullItem>) => reviewPill(pull(1, facts), 'SamChen').text
    expect(own({ state: { checks: 'ERROR' } })).toBe('Checks failed')
    expect(own({ state: { mergeable: 'CONFLICTING' } })).toBe('Conflicts')
    expect(own({})).toBe('Waiting for review')
  })
  it('leave failed checks to the CI column when it shows', () => {
    const mine = pull(1, { author: { login: 'me' }, state: { checks: 'FAILURE' } })
    expect(reviewPill(mine, 'me', true).text).toBe('Waiting for review')
    expect(reviewPick(mine, 'me', true)).toEqual({ kind: 'review', value: 'needs' })
  })
  it('have no checks dot without checks', () => expect(checksPill(pull(1, { state: {} }))).toBeNull())
})

describe('canApprovePull', () => {
  it('leaves out your own, drafts and what you approved, until a new review is asked of you', () => {
    expect(canApprovePull(pull(1), 'me')).toBe(true)
    expect(canApprovePull(pull(1, { author: { login: 'me' } }), 'me')).toBe(false)
    expect(canApprovePull(pull(1, { draft: true }), 'me')).toBe(false)
    expect(canApprovePull(pull(1, { myReview: 'APPROVED' }), 'me')).toBe(false)
    expect(canApprovePull(pull(1, { myReview: 'APPROVED', waiting: true }), 'me')).toBe(true)
    expect(canActOnPull(pull(1, { myReview: 'APPROVED', canPush: false }), 'me')).toBe(false)
  })
})

describe('canMergeNow', () => {
  it('follows the merge state, your access and the draft', () => {
    const clean = { state: { mergeState: 'CLEAN' } }
    expect(canMergeNow(pull(1, clean))).toBe(true)
    expect(canMergeNow(pull(1, { state: { mergeState: 'UNSTABLE' } }))).toBe(true)
    expect(canMergeNow(pull(1))).toBe(false)
    expect(canMergeNow(pull(1, { state: undefined }))).toBe(false)
    expect(canMergeNow(pull(1, { ...clean, canPush: false }))).toBe(false)
    expect(canMergeNow(pull(1, { ...clean, draft: true }))).toBe(false)
  })
})
