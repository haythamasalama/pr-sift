import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import type { PrStatus } from '@pr-sift/core'
import PrSummary from '../../../src/features/review/PrSummary.vue'
import type { Conversation } from '../../../src/features/review/conversation'
import type { PrInfo } from '../../../src/lib/types'

const info: PrInfo = {
  title: 'Ship',
  author: 'sam',
  authorAvatar: 'https://avatars.githubusercontent.com/u/1?s=40',
  base: 'main',
  head: 'feat/ship',
  commits: 3,
  state: 'open',
}
const conversation: Conversation = {
  conversation: 2,
  code: 5,
  byFile: new Map(),
  threads: new Map(),
  discussion: [],
  reviews: { approvals: 0, changesRequested: 0, mine: null },
  readiness: 'ready',
}

describe('PrSummary', () => {
  it('says who, from which branch into which, and its state', async () => {
    const wrapper = mount(PrSummary, { props: { info, conversation: null } })
    for (const word of ['sam', 'Open', '3 commits']) expect(wrapper.text()).toContain(word)
    expect(wrapper.findAll('button[aria-label^="Copy "]').map((b) => b.text())).toEqual(['feat/ship', 'main'])
    // What stands in the way of the merge already says that it is open.
    await wrapper.setProps({
      status: { chip: { kind: 'conflicts', label: 'Conflicts', tone: 'danger' }, mergeBlocked: 'Conflicts' } as PrStatus,
    })
    expect(wrapper.text()).toContain('Conflicts')
    expect(wrapper.text()).not.toContain('Open')
  })

  it('links what stands in the way to where GitHub settles it', async () => {
    const pr = { owner: 'acme', repo: 'shop', number: 7 }
    const status = {
      chip: { kind: 'checks-failing', label: '1 check failing', tone: 'danger' },
      bar: { tone: 'danger', title: '1 check failed.', detail: 'Unit tests', action: 'view-checks' },
      mergeBlocked: 'Required checks are failing',
    } as PrStatus
    const wrapper = mount(PrSummary, { props: { info, conversation: null, pr, status } })
    const link = wrapper.get('a')
    expect(link.text()).toBe('1 check failing')
    expect(link.attributes()).toMatchObject({
      href: 'https://github.com/acme/shop/pull/7/checks',
      title: '1 check failed. Unit tests View checks',
    })
  })

  it('opens the conversation inside the review instead of linking to GitHub', async () => {
    const wrapper = mount(PrSummary, { props: { info, conversation } })
    const count = wrapper.get('button[aria-label^="7 comments"]')
    expect(count.text()).toBe('7')
    expect(wrapper.find('a').exists()).toBe(false)
    await count.trigger('click')
    expect(wrapper.emitted('update:panel')).toEqual([['conversation']])
  })

  it('toggles the description', async () => {
    const wrapper = mount(PrSummary, { props: { info: { ...info, state: 'merged' }, conversation: null, panel: 'description' } })
    expect(wrapper.text()).toContain('Merged')
    await wrapper.get('button[title="Show the pull request description"]').trigger('click')
    expect(wrapper.emitted('update:panel')).toEqual([[null]])
  })

  it('copies a branch name when you click it', async () => {
    const writeText = vi.fn(async () => {})
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const wrapper = mount(PrSummary, { props: { info, conversation: null } })
    await wrapper.get('button[aria-label="Copy feat/ship"]').trigger('click')
    await vi.waitFor(() => expect(wrapper.get('button[aria-label="Copy feat/ship"]').attributes('title')).toBe('Copied'))
    expect(writeText).toHaveBeenCalledWith('feat/ship')
  })
})
