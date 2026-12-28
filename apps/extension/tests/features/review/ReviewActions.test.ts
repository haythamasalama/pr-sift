import { enableAutoUnmount, mount } from '@vue/test-utils'
import { shallowRef } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ReviewActions from '../../../src/features/review/ReviewActions.vue'
import type { Conversation } from '../../../src/features/review/conversation'
import { portalTargetKey } from '../../../src/lib/portal'
import type { PrInfo } from '../../../src/lib/types'
import { PR } from '@pr-sift/core/testing'
import { prStatus, type PrStatus } from '@pr-sift/core'
import { installChrome } from '../../helpers/chrome'

enableAutoUnmount(afterEach)

const info: PrInfo = { title: 'Ship', author: 'sam', base: 'main', head: 'feat/ship', state: 'open' }

const conversation = (overrides: Partial<Conversation> = {}): Conversation => ({
  conversation: 0,
  code: 0,
  byFile: new Map(),
  threads: new Map(),
  canMerge: true,
  canBypass: false,
  discussion: [],
  viewer: 'lee',
  reviews: { approvals: 0, changesRequested: 0, mine: null },
  readiness: 'ready',
  ...overrides,
})

function mountActions(props: { info?: PrInfo; conversation?: Conversation | null; status?: PrStatus | null; canAct?: boolean } = {}) {
  installChrome()
  const target = document.createElement('div')
  document.body.appendChild(target)
  return mount(ReviewActions, {
    props: { pr: PR, info, headSha: 'abc', canAct: true, conversation: conversation(), method: 'squash', ...props },
    global: { provide: { [portalTargetKey as symbol]: shallowRef(target) } },
    attachTo: document.body,
  })
}

const mergeButton = (wrapper: ReturnType<typeof mountActions>) => wrapper.get('button[aria-label^="Squash and merge"]')

describe('ReviewActions', () => {
  it('opens the merge window for an assistant only when the button could', async () => {
    const open = (wrapper: ReturnType<typeof mountActions>) => (wrapper.vm as unknown as { openMerge(ai: boolean): string }).openMerge(true)
    expect(open(mountActions({ canAct: false }))).toBe('Add a GitHub token in settings')
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(open(mountActions())).toBe('')
    await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).not.toBeNull())
  })

  it('leads with Approve until you approve, then with Merge', () => {
    const before = mountActions()
    expect(before.text()).toContain('Approve')
    expect(mergeButton(before).attributes('data-variant')).toBe('outline')

    const after = mountActions({ conversation: conversation({ reviews: { approvals: 1, changesRequested: 0, mine: 'approved' } }) })
    expect(after.text()).toContain('Approved')
    expect(mergeButton(after).attributes('data-variant')).toBe('success')
  })

  it('keeps Approve in place for the author, disabled with the reason', () => {
    const wrapper = mountActions({ conversation: conversation({ viewer: 'Sam' }) })
    const approve = wrapper.findAll('button').find((b) => b.text().includes('Approve'))!
    expect(approve.attributes('disabled')).toBeDefined()
    expect(approve.element.parentElement!.getAttribute('title')).toBe("You can't approve your own pull request")
    expect(mergeButton(wrapper).attributes('data-variant')).toBe('success')
  })

  it('knows you wrote the pull request from the page when GitHub could not be asked', () => {
    const meta = document.createElement('meta')
    meta.name = 'user-login'
    meta.content = 'sam'
    document.head.appendChild(meta)
    try {
      const wrapper = mountActions({ conversation: null })
      const approve = wrapper.findAll('button').find((b) => b.text().includes('Approve'))!
      expect(approve.attributes('disabled')).toBeDefined()
    } finally {
      meta.remove()
    }
  })

  it('says why a merge may not go through', () => {
    const status = prStatus({
      state: 'open',
      mergeableState: 'unstable',
      checks: { total: 3, failing: [], pending: 1 },
      approvals: 0,
      changesRequested: 0,
    })
    const wrapper = mountActions({ status })
    expect(mergeButton(wrapper).attributes('title')).toBe('Squash and merge · Checks running')
  })

  it('keeps Merge in place but disabled, with the reason, when GitHub would refuse it', () => {
    const status = prStatus({ state: 'open', mergeableState: 'dirty', approvals: 0, changesRequested: 0, base: 'main' })
    const wrapper = mountActions({ status })
    expect(mergeButton(wrapper).attributes('disabled')).toBeDefined()
    expect(mergeButton(wrapper).element.parentElement!.getAttribute('title')).toBe('Can’t merge: Has merge conflicts')
  })

  it('lets you merge a blocked pull request when you may bypass its rules', () => {
    const status = prStatus({ state: 'open', mergeableState: 'blocked', approvals: 0, changesRequested: 0, base: 'main' })
    const wrapper = mountActions({ status, conversation: conversation({ readiness: 'blocked', canBypass: true }) })
    expect(mergeButton(wrapper).attributes('disabled')).toBeUndefined()
    expect(mergeButton(wrapper).attributes('title')).toBe('Squash and merge · You can bypass the rules')
  })

  it('keeps Approve and Merge in place once the pull request is merged, both disabled', () => {
    const wrapper = mountActions({ info: { ...info, state: 'merged' } })
    const approve = wrapper.findAll('button').find((b) => b.text().includes('Approve'))!
    expect(approve.attributes('disabled')).toBeDefined()
    const merge = wrapper.get('button[aria-label^="Merged"]')
    expect(merge.attributes('disabled')).toBeDefined()
  })

  it('keeps Merge disabled without a token', () => {
    const wrapper = mountActions({ canAct: false })
    expect(mergeButton(wrapper).attributes('disabled')).toBeDefined()
  })
})
