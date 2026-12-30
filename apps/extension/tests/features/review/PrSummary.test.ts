import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import type { PrStatus, StatusAction, StatusPill } from '@pr-sift/core'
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
  descriptionHtml: '<p>Ships it.</p>',
}
const pr = { owner: 'acme', repo: 'shop', number: 7 }
const conflicts: StatusPill = {
  kind: 'conflicts',
  tone: 'danger',
  label: 'Merge conflicts',
  hint: 'It has conflicts with main.',
  action: 'resolve-conflicts',
}
const pills = (...list: StatusPill[]): PrStatus => ({ pills: list, mergeBlocked: '' })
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
  it('says who, where it stands, from which branch into which, and what there is to read, in that order', async () => {
    const wrapper = mount(PrSummary, { props: { info, conversation, status: pills(conflicts), pr } })
    const text = wrapper.text()
    const order = ['sam', 'Merge conflicts', 'feat/ship', 'main', '3 commits', 'Comments', 'Description'].map((word) => text.indexOf(word))
    expect(order).toEqual([...order].sort((a, b) => a - b))
    expect(order).not.toContain(-1)
    expect(wrapper.findAll('button[aria-label^="Copy "]').map((b) => b.text())).toEqual(['feat/ship', 'main'])
    // What stands in the way of the merge already says that it is open.
    expect(text).not.toContain('Open')
  })

  it('says what is known at once and waits for the rest', async () => {
    const wrapper = mount(PrSummary, { props: { info, conversation: null } })
    expect(wrapper.text()).toContain('Open')
    await wrapper.setProps({ checking: true, canAct: true, reading: true })
    expect(wrapper.text()).not.toContain('Open')
    expect(wrapper.find('[aria-label="Checking the merge status"]').exists()).toBe(true)
    await wrapper.setProps({ info: { ...info, state: 'draft' } })
    expect(wrapper.text()).toContain('Draft')
  })

  it('puts two states side by side, each with what settles it', () => {
    const approval: StatusPill = { kind: 'needs-approval', tone: 'attention', label: 'Needs approval', hint: 'main needs an approval.' }
    const wrapper = mount(PrSummary, { props: { info, conversation, status: pills(approval, conflicts), pr } })
    expect(wrapper.findAll('[data-state-pill]').map((p) => p.text())).toEqual(['Needs approval', 'Merge conflictsResolve'])
    expect(wrapper.get('a').attributes('href')).toBe('https://github.com/acme/shop/pull/7/conflicts')
  })

  it('runs the action beside a state once, and only for someone signed in', async () => {
    const draft: StatusPill = { kind: 'draft', tone: 'attention', label: 'Draft', hint: '', action: 'ready-for-review' }
    const wrapper = mount(PrSummary, { props: { info, conversation, status: pills(draft), pr } })
    expect(wrapper.text()).not.toContain('Ready for review')
    await wrapper.setProps({ canAct: true })
    const button = wrapper.get('[data-state-pill] button')
    await button.trigger('click')
    await button.trigger('click')
    const [first, ...more] = wrapper.emitted<[StatusAction, () => void]>('act')!
    expect([first![0], more]).toEqual(['ready-for-review', []])
    expect(button.attributes('disabled')).toBeDefined()
    first![1]()
    await wrapper.vm.$nextTick()
    expect(button.attributes('disabled')).toBeUndefined()
  })

  it('opens the comments when changes were requested', async () => {
    const changes: StatusPill = { kind: 'changes-requested', tone: 'danger', label: 'Changes requested', hint: '', action: 'see-comments' }
    const wrapper = mount(PrSummary, { props: { info, conversation, status: pills(changes), pr, canAct: true } })
    await wrapper.get('[data-state-pill] button').trigger('click')
    expect(wrapper.emitted('update:panel')).toEqual([['conversation']])
    expect(wrapper.emitted('act')).toBeUndefined()
  })

  it('says that there is no description instead of opening nothing', async () => {
    const wrapper = mount(PrSummary, { props: { info: { ...info, descriptionHtml: ' ' }, conversation } })
    expect(wrapper.text()).toContain('No description')
    expect(wrapper.find('button[title="Show the pull request description"]').exists()).toBe(false)
  })

  it('opens the conversation inside the review instead of linking to GitHub', async () => {
    const wrapper = mount(PrSummary, { props: { info, conversation } })
    const count = wrapper.get('button[aria-label^="7 comments"]')
    expect(count.text()).toBe('Comments7')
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
