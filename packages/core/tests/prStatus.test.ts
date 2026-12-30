import { describe, expect, it } from 'vitest'
import { prStatus, summarizeChecks, type StatusInput } from '../src/prStatus'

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

describe('prStatus', () => {
  it.each([
    ['dirty', 'conflicts', 'resolve-conflicts', 'Has merge conflicts'],
    ['behind', 'behind', 'update-branch', 'Update the branch from its base first'],
    ['clean', 'ready', undefined, ''],
    ['has_hooks', 'ready', undefined, ''],
    ['unknown', 'checking', undefined, ''],
    [undefined, 'checking', undefined, ''],
  ])('maps mergeable_state %s', (state, kind, action, blocked) => {
    const status = prStatus(open({ mergeableState: state, checks: idle }))
    expect(status.chip?.kind).toBe(kind)
    expect(status.bar?.action).toBe(action)
    expect(status.mergeBlocked).toBe(blocked)
  })

  it('tells apart the reasons GitHub blocks a merge', () => {
    const blocked = (over: Partial<StatusInput>) => prStatus(open({ mergeableState: 'blocked', ...over }))
    expect(blocked({ checks: { total: 2, failing: ['lint'], pending: 0 } }).chip?.kind).toBe('checks-failing')
    expect(blocked({ checks: idle, changesRequested: 1 }).chip?.kind).toBe('changes-requested')
    expect(blocked({ checks: { total: 2, failing: [], pending: 1 } }).chip?.kind).toBe('checks-running')
    expect(blocked({ checks: idle }).chip?.kind).toBe('needs-approval')
    expect(blocked({ checks: idle, approvals: 1 }).chip?.kind).toBe('blocked')
    expect(blocked({ checks: idle }).mergeBlocked).toBe('Needs an approval first')
  })

  it('lets an unstable pull request merge but says which checks fail', () => {
    const failing = prStatus(open({ mergeableState: 'unstable', checks: { total: 3, failing: ['lint', 'e2e'], pending: 0 } }))
    expect(failing.chip?.label).toBe('2 checks failing')
    expect(failing.bar?.detail).toBe('lint, e2e')
    expect(failing.mergeBlocked).toBe('')
    expect(prStatus(open({ mergeableState: 'unstable', checks: { total: 3, failing: [], pending: 2 } })).chip?.kind).toBe('checks-running')
  })

  it('covers drafts, merged and closed pull requests with the action GitHub offers', () => {
    const draft = prStatus(open({ state: 'draft', mergeableState: 'draft', isAuthor: true }))
    expect([draft.bar?.action, draft.mergeBlocked]).toEqual(['ready-for-review', 'Still a draft'])
    expect([draft.bar?.kind, draft.bar?.tone]).toEqual(['draft', 'attention'])
    expect(prStatus(open({ state: 'draft', canPush: false })).bar?.action).toBeUndefined()

    const merged = prStatus(open({ state: 'merged', merged: { by: 'sam' }, headDeletable: true, canPush: true }))
    expect([merged.bar?.title, merged.bar?.action, merged.chip]).toEqual(['Merged into main by sam.', 'delete-branch', null])
    expect(prStatus(open({ state: 'merged', headDeletable: false })).bar?.action).toBeUndefined()

    const closed = prStatus(open({ state: 'closed', isAuthor: true }))
    expect([closed.bar?.action, closed.mergeBlocked]).toEqual(['reopen', 'Closed'])
  })

  it('says when auto-merge is on, the repository is archived or you cannot merge', () => {
    const auto = prStatus(
      open({ mergeableState: 'blocked', approvals: 0, checks: idle, autoMerge: { method: 'squash', by: 'sam' }, canPush: true }),
    )
    expect([auto.bar?.title, auto.bar?.action]).toEqual(['Auto-merge is on (squash).', 'disable-auto-merge'])

    const archived = prStatus(open({ mergeableState: 'clean', archived: true }))
    expect(archived.mergeBlocked).toBe('This repository is archived')
    expect(archived.bar?.action).toBeUndefined()
    expect(archived.readOnly).toBe(true)

    expect(prStatus(open({ mergeableState: 'clean', canPush: false })).mergeBlocked).toBe("You can't merge in this repository")
  })
})
