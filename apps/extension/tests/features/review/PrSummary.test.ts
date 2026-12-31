import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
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

  describe('the state', () => {
    const draft: StatusPill = { kind: 'draft', tone: 'attention', label: 'Draft', hint: '', action: 'ready-for-review' }
    const approval: StatusPill = { kind: 'needs-approval', tone: 'attention', label: 'Needs approval', hint: 'main needs an approval.' }
    const show = (status: PrStatus, props = {}) =>
      mount(PrSummary, { props: { info, conversation, status, pr, canAct: true, ...props }, attachTo: document.body })
    const press = async (wrapper: VueWrapper) => {
      await wrapper.get('[data-state-pill]').trigger('click')
      await flushPromises()
    }
    const card = () => document.querySelector<HTMLElement>('[data-slot="popover-content"]')
    const button = (name: string) => [...(card()?.querySelectorAll('button') ?? [])].find((b) => b.textContent!.trim() === name)

    afterEach(() => (document.body.innerHTML = ''))

    it('is one pill that opens every state with what settles it', async () => {
      const wrapper = show(pills(conflicts, approval))
      expect(wrapper.findAll('[data-state-pill]').map((p) => p.text())).toEqual(['Merge conflicts+1'])
      await press(wrapper)
      expect([...card()!.querySelectorAll('[data-state-row] p:first-child')].map((p) => p.textContent)).toEqual([
        'Merge conflicts',
        'Needs approval',
      ])
      expect(card()!.querySelector('a')!.href).toBe('https://github.com/acme/shop/pull/7/conflicts')
      expect(button('Close pull request')).toBeUndefined()
      wrapper.unmount()
    })

    it('opens nothing when there is nothing to do', () => {
      expect(show(pills(approval)).get('[data-state-pill]').element.tagName).toBe('SPAN')
      expect(show(pills(draft), { canAct: false }).get('[data-state-pill]').element.tagName).toBe('SPAN')
    })

    it('runs an action once and closes when it is done', async () => {
      const wrapper = show(pills(draft))
      await press(wrapper)
      button('Ready for review')!.click()
      button('Ready for review')!.click()
      await wrapper.vm.$nextTick()
      const [first, ...more] = wrapper.emitted<[StatusAction, () => void]>('act')!
      expect([first![0], more, button('Ready for review')!.disabled]).toEqual(['ready-for-review', [], true])
      first![1]()
      await vi.waitFor(() => expect(wrapper.get('[data-state-pill]').attributes('data-state')).toBe('closed'))
      wrapper.unmount()
    })

    it('opens the comments when changes were requested', async () => {
      const changes: StatusPill = {
        kind: 'changes-requested',
        tone: 'danger',
        label: 'Changes requested',
        hint: '',
        action: 'see-comments',
      }
      const wrapper = show(pills(changes))
      await press(wrapper)
      button('See comments')!.click()
      expect(wrapper.emitted('update:panel')).toEqual([['conversation']])
      expect(wrapper.emitted('act')).toBeUndefined()
      wrapper.unmount()
    })

    it('has closing it at the foot, for whoever can', async () => {
      const wrapper = show({ ...pills(approval), canClose: true })
      await press(wrapper)
      button('Close pull request')!.click()
      expect(wrapper.emitted<[StatusAction]>('act')![0]![0]).toBe('close')
      wrapper.unmount()
    })
  })

  it('says that there is no description instead of opening nothing', async () => {
    const wrapper = mount(PrSummary, { props: { info: { ...info, descriptionHtml: ' ' }, conversation } })
    expect(wrapper.text()).toContain('No description')
    expect(wrapper.find('button[title="Show the pull request description"]').exists()).toBe(false)
  })

  it('says nothing about a description that could not be read', () => {
    const wrapper = mount(PrSummary, { props: { info: { ...info, descriptionHtml: undefined }, conversation } })
    expect(wrapper.text().toLowerCase()).not.toContain('description')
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
