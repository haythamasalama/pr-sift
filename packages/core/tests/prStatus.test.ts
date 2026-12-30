import { describe, expect, it } from 'vitest'
import { prStatus, statePill, summarizeChecks, type StatusInput } from '../src/prStatus'

const open = (over: Partial<StatusInput> = {}): StatusInput => ({ state: 'open', approvals: 0, changesRequested: 0, base: 'main', ...over })
const idle = { total: 2, failing: [], pending: 0 }

describe('summarizeChecks', () => {
  it('counts failed and running check runs and the latest status per context', () => {
    const summary = summarizeChecks(
      [
        { name: 'lint', status: 'completed', conclusion: 'failure' },
        { name: 'tests', status: 'in_progress', conclusion: null },
        { name: 'build', status: 'completed', conclusion: 'success' },
        { name: 'deploy', status: 'completed', conclusion: 'timed_out' },
      ],
      [
        { context: 'ci/old', state: 'error' },
        { context: 'ci/old', state: 'success' },
        { context: 'ci/wait', state: 'pending' },
      ],
    )
    expect(summary).toEqual({ total: 6, failing: ['lint', 'deploy', 'ci/old'], pending: 2 })
  })
})

const kinds = (over: Partial<StatusInput>) => prStatus(open(over)).pills.map((pill) => pill.kind)
const failing = { total: 5, failing: ['lint', 'e2e'], pending: 0 }
const running = { total: 5, failing: [], pending: 2 }

describe('prStatus', () => {
  // Every state of the approved design, and the ones that hold together, the most pressing first.
  it.each<[string, Partial<StatusInput>, string[]]>([
    ['your review was asked for', { mergeableState: 'blocked', yourReview: true, decision: 'REVIEW_REQUIRED' }, ['Needs your review']],
    ['someone else was asked', { mergeableState: 'clean', waitingFor: 1 }, ['Needs review']],
    ['a rule needs an approval', { mergeableState: 'blocked', decision: 'REVIEW_REQUIRED', checks: idle }, ['Needs approval']],
    ['changes were asked for', { mergeableState: 'blocked', changesRequested: 1, checks: idle }, ['Changes requested']],
    ['approved, checks still running', { mergeableState: 'blocked', approvals: 1, checks: running }, ['Checks running', 'Approved']],
    ['nothing in the way', { mergeableState: 'clean', approvals: 1, checks: idle }, ['Ready to merge']],
    ['checks running', { mergeableState: 'unstable', checks: running }, ['Checks running']],
    ['checks failing', { mergeableState: 'unstable', checks: failing }, ['2 checks failing']],
    ['checks not passing, without their names', { mergeableState: 'unstable', checks: idle }, ['Checks not passing']],
    ['conflicts', { mergeableState: 'dirty' }, ['Merge conflicts']],
    ['conflicts and no approval', { mergeableState: 'dirty', decision: 'REVIEW_REQUIRED' }, ['Merge conflicts', 'Needs approval']],
    ['behind its base', { mergeableState: 'behind' }, ['Behind main']],
    ['behind its base and no approval', { mergeableState: 'behind', decision: 'REVIEW_REQUIRED' }, ['Needs approval', 'Behind main']],
    ['a rule blocks it', { mergeableState: 'blocked', decision: null, checks: idle }, ['Blocked']],
    ['approved, and a rule blocks it', { mergeableState: 'blocked', approvals: 1, checks: idle }, ['Blocked', 'Approved']],
    [
      'auto-merge waits for an approval',
      { mergeableState: 'blocked', decision: 'REVIEW_REQUIRED', autoMerge: { method: 'squash' } },
      ['Needs approval', 'Auto-merge on'],
    ],
    [
      'four things hold at once',
      { mergeableState: 'dirty', yourReview: true, checks: failing, autoMerge: { method: 'squash' } },
      ['Merge conflicts', '2 checks failing', 'Needs your review', 'Auto-merge on'],
    ],
    ['its turn in the queue', { mergeableState: 'blocked', approvals: 1, queue: { position: 2 } }, ['In merge queue']],
    ['a draft', { state: 'draft', mergeableState: 'draft', checks: idle }, ['Draft']],
    ['a draft with failed checks', { state: 'draft', checks: failing }, ['Draft', '2 checks failing']],
    ['a draft with running checks', { state: 'draft', checks: running }, ['Draft', 'Checks running']],
    ['a draft with conflicts', { state: 'draft', mergeableState: 'dirty' }, ['Draft', 'Merge conflicts']],
    ['merged', { state: 'merged' }, ['Merged']],
    ['closed', { state: 'closed' }, ['Closed']],
    ['archived', { mergeableState: 'clean', archived: true }, ['Archived']],
    ['still being checked', { mergeableState: 'unknown' }, ['Checking']],
    ['no answer yet', {}, ['Checking']],
  ])('says it when %s', (_, input, labels) => {
    expect(prStatus(open(input)).pills.map((pill) => pill.label)).toEqual(labels)
  })

  it('gives each state the action that settles it, to whoever can take it', () => {
    const actions = (over: Partial<StatusInput>) => prStatus(open(over)).pills.map((pill) => pill.action)
    expect(actions({ mergeableState: 'dirty' })).toEqual(['resolve-conflicts'])
    expect(actions({ mergeableState: 'behind' })).toEqual(['update-branch'])
    expect(actions({ mergeableState: 'behind', canPush: false })).toEqual([undefined])
    expect(actions({ mergeableState: 'unstable', checks: failing })).toEqual(['view-checks'])
    expect(actions({ mergeableState: 'blocked', changesRequested: 1 })).toEqual(['see-comments'])
    expect(actions({ state: 'draft', isAuthor: true })).toEqual(['ready-for-review'])
    expect(actions({ state: 'draft', canPush: false })).toEqual([undefined])
    expect(actions({ state: 'merged', headDeletable: true, canPush: true })).toEqual(['delete-branch'])
    expect(actions({ state: 'merged', headDeletable: false })).toEqual([undefined])
    expect(actions({ state: 'closed', isAuthor: true })).toEqual(['reopen'])
    expect(actions({ state: 'closed', isAuthor: true, archived: true })).toEqual([undefined])
    const auto = { mergeableState: 'clean', autoMerge: { method: 'squash', by: 'sam' } }
    expect(actions({ ...auto, canPush: true })).toEqual([undefined, 'disable-auto-merge'])
    expect(actions(auto)).toEqual([undefined, undefined])
  })

  it('can be closed while it is open, by its author or whoever can push', () => {
    const closes = (over: Partial<StatusInput>) => prStatus(open(over)).canClose
    expect([closes({ isAuthor: true }), closes({ canPush: true }), closes({ state: 'draft', isAuthor: true })]).toEqual([true, true, true])
    expect([closes({}), closes({ canPush: false })]).toEqual([false, false])
    const yours = { isAuthor: true, canPush: true }
    expect([closes({ ...yours, state: 'merged' }), closes({ ...yours, state: 'closed' }), closes({ ...yours, archived: true })]).toEqual([
      false,
      false,
      false,
    ])
  })

  it('keeps the whole sentence for whoever points at a state', () => {
    const hint = (over: Partial<StatusInput>) => prStatus(open(over)).pills[0]!.hint
    expect(hint({ mergeableState: 'unstable', checks: { ...failing, failing: ['a', 'b', 'c', 'd', 'e'] } })).toBe(
      'Failed: a, b, c and 2 more.',
    )
    expect(hint({ state: 'merged', merged: { by: 'sam' } })).toBe('Merged into main by sam.')
    expect(hint({ mergeableState: 'blocked', decision: 'REVIEW_REQUIRED', approvals: 1 })).toBe(
      '1 approval so far, and main needs more before it merges.',
    )
    expect(hint({ mergeableState: 'clean', queue: { position: 2 } })).toBe(
      'Number 2 in the queue. It merges into main when its turn comes.',
    )
  })

  it('gives a short reason only when GitHub would refuse the merge', () => {
    const blocked = (over: Partial<StatusInput>) => prStatus(open(over)).mergeBlocked
    expect(blocked({ mergeableState: 'clean' })).toBe('')
    expect(blocked({ mergeableState: 'has_hooks' })).toBe('')
    expect(blocked({ mergeableState: 'unstable', checks: failing })).toBe('')
    expect(blocked({ mergeableState: 'unknown' })).toBe('')
    expect(blocked({ mergeableState: 'dirty' })).toBe('Has merge conflicts')
    expect(blocked({ mergeableState: 'behind' })).toBe('Update the branch from its base first')
    expect(blocked({ mergeableState: 'blocked', checks: failing })).toBe('Required checks are failing')
    expect(blocked({ mergeableState: 'blocked', checks: running })).toBe('Waiting for required checks')
    expect(blocked({ mergeableState: 'blocked', changesRequested: 1 })).toBe('Changes were requested')
    expect(blocked({ mergeableState: 'blocked', checks: idle })).toBe('Needs an approval first')
    expect(blocked({ mergeableState: 'blocked', yourReview: true, decision: 'REVIEW_REQUIRED' })).toBe('Needs an approval first')
    expect(blocked({ mergeableState: 'blocked', decision: null })).toBe('A rule on main blocks the merge')
    expect(blocked({ mergeableState: 'clean', queue: {} })).toBe('Already in the merge queue')
    expect(blocked({ state: 'draft' })).toBe('Still a draft')
    expect(blocked({ state: 'closed' })).toBe('Closed')
    expect(blocked({ mergeableState: 'clean', canPush: false })).toBe("You can't merge in this repository")
  })

  it('guesses that an approval is missing only when GitHub did not say what blocks it', () => {
    expect(kinds({ mergeableState: 'blocked', checks: idle })).toEqual(['needs-approval'])
    expect(kinds({ mergeableState: 'blocked', checks: running })).toEqual(['checks-running'])
    expect(kinds({ mergeableState: 'blocked', checks: idle, decision: null })).toEqual(['blocked'])
  })

  it('never asks you to review your own pull request', () => {
    expect(kinds({ mergeableState: 'clean', yourReview: true, isAuthor: true })).toEqual(['ready'])
  })

  it('locks an archived repository', () => {
    const archived = prStatus(open({ mergeableState: 'clean', archived: true }))
    expect([archived.mergeBlocked, archived.readOnly, archived.pills[0]!.action]).toEqual(['This repository is archived', true, undefined])
  })

  it('names the state alone when nothing else is known', () => {
    expect((['open', 'draft', 'merged', 'closed'] as const).map((state) => statePill(state).label)).toEqual([
      'Open',
      'Draft',
      'Merged',
      'Closed',
    ])
  })
})
