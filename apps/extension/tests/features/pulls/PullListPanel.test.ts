import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { shallowRef } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { PullItem } from '@pr-sift/core'
import { pullItem } from '@pr-sift/core/testing'
import PullListPanel from '../../../src/features/pulls/PullListPanel.vue'
import { shellKey, type ShellContext } from '../../../src/features/nav/shell'
import { portalTargetKey } from '../../../src/lib/portal'
import type { PullListRef } from '../../../src/lib/types'
import { installChrome } from '../../helpers/chrome'
import { githubPulls } from '../../helpers/githubPulls'

enableAutoUnmount(afterEach)
afterEach(() => (document.body.innerHTML = ''))

async function openList(pulls: PullItem[], { list, view, token = 't' }: { list?: PullListRef; view?: unknown; token?: string } = {}) {
  const github = githubPulls(pulls)
  const { store } = installChrome(github.respond)
  if (token) store.token = token
  if (view) store.pullView = view
  const target = document.createElement('div')
  document.body.appendChild(target)
  const openCode = vi.fn()
  const wrapper = mount(PullListPanel, {
    props: { list: list ?? { scope: 'repo', owner: 'acme', repo: 'shop' } },
    global: {
      provide: { [portalTargetKey as symbol]: shallowRef(target), [shellKey as symbol]: { openCode } as Partial<ShellContext> },
    },
    attachTo: document.body,
  })
  await flushPromises()
  const row = (number: number) => wrapper.findAll('li').find((li) => li.text().includes(`#${number}`))!
  const rows = () => wrapper.findAll('li').map((li) => Number(/#(\d+)/.exec(li.text())![1]))
  const button = (number: number, name: string) =>
    row(number)
      .findAll('button')
      .find((b) => b.text().trim() === name)
  return { wrapper, github, store, row, rows, button, openCode }
}

const LIST = [
  pullItem(1, { title: 'Cart drawer', waiting: true }),
  pullItem(2, { title: 'Mine', author: { login: 'octo-dev' }, decision: 'APPROVED', state: { mergeState: 'CLEAN' } }),
  pullItem(3, { title: 'Early idea', draft: true }),
]

describe('PullListPanel', () => {
  it('asks for a token first, and loads as soon as there is one', async () => {
    const { wrapper, github } = await openList(LIST, { token: '' })
    expect(wrapper.text()).toContain('Connect GitHub to see the list')
    expect(github.queries).toEqual([])
  })

  it('says how many are open, for its tab', async () => {
    const { wrapper } = await openList(LIST)
    expect(wrapper.emitted('total')).toEqual([[3]])
  })

  it('shows Approve and Merge only where you can use them', async () => {
    const { button } = await openList(LIST)
    expect(button(1, 'Approve')).toBeDefined()
    expect(button(1, 'MergeSquash and merge')).toBeUndefined()
    expect(button(2, 'Approve')).toBeUndefined()
    expect(button(2, 'MergeSquash and merge')).toBeDefined()
    expect(button(3, 'Approve')).toBeUndefined()
  })

  it('approves the commit the row shows, in one click', async () => {
    const { github, button } = await openList(LIST)
    github.pulls = [{ ...LIST[0]!, myReview: 'APPROVED' }, ...LIST.slice(1)]
    await button(1, 'Approve')!.trigger('click')
    await flushPromises()
    expect(github.writes).toEqual([
      { path: '/repos/acme/shop/pulls/1/reviews', method: 'POST', body: { event: 'APPROVE', commit_id: 'sha-1' } },
    ])
    expect(button(1, 'Approved')).toBeDefined()
  })

  it('shows the CI column only where a pull request runs CI, and filters by its result', async () => {
    const { row, rows } = await openList([pullItem(1, { state: { checks: 'SUCCESS' } }), pullItem(2, { state: {} })])
    expect(row(2).find('[aria-label="Filter by No CI checks ran"]').exists()).toBe(true)
    await row(1).get('[aria-label="Filter by CI checks passed"]').trigger('click')
    expect(rows()).toEqual([1])

    const without = await openList([pullItem(1, { state: {} })])
    expect(without.wrapper.find('[aria-label^="Filter by No CI"]').exists()).toBe(false)
  })

  it('searches, and Escape empties the search before it closes anything', async () => {
    const { wrapper, rows } = await openList(LIST)
    const search = wrapper.get<HTMLInputElement>('[aria-label="Search pull requests"]')
    await search.setValue('drawer')
    expect(rows()).toEqual([1])
    const outside = vi.fn()
    document.addEventListener('keydown', outside)
    await search.trigger('keydown', { key: 'Escape' })
    expect(outside).not.toHaveBeenCalled()
    expect(rows()).toEqual([1, 2, 3])
    await search.trigger('keydown', { key: 'Escape' })
    expect(outside).toHaveBeenCalledOnce()
    document.removeEventListener('keydown', outside)
  })

  it('filters by the label, author or status clicked on a row, without opening it', async () => {
    const labels = [{ name: 'bug', color: 'd73a4a' }]
    const { wrapper, row, rows } = await openList([
      pullItem(1, { labels, author: { login: 'samchen' } }),
      pullItem(2, { author: { login: 'samchen' }, decision: 'APPROVED' }),
      pullItem(3, { labels, author: { login: 'ninapark' } }),
    ])
    const click = (number: number, name: string) => row(number).get(`[aria-label="Filter by ${name}"]`).trigger('click')

    await click(1, 'the label bug')
    expect(rows()).toEqual([1, 3])
    await click(3, 'the author ninapark')
    expect(rows()).toEqual([3])
    await click(3, 'the author ninapark')
    await click(3, 'the label bug')
    expect(rows()).toEqual([1, 2, 3])
    await click(2, 'Approved')
    expect(rows()).toEqual([2])
    const bar = wrapper.get('[aria-label="Active filters"]')
    expect(bar.text()).toContain('Showing 1 of 3')
    expect(bar.text()).toContain('ReviewApproved')
    expect(wrapper.emitted('open')).toBeUndefined()

    await row(2).get('a').trigger('click')
    expect(wrapper.emitted('open')).toHaveLength(1)

    await bar
      .findAll('button')
      .find((b) => b.text() === 'Clear all')!
      .trigger('click')
    expect(rows()).toEqual([1, 2, 3])
    expect(wrapper.find('[aria-label="Active filters"]').exists()).toBe(false)
  })

  it('offers to clear the filters when nothing matches', async () => {
    const { wrapper, rows } = await openList(LIST)
    await wrapper.get('[aria-label="Search pull requests"]').setValue('nothing like this')
    expect(wrapper.text()).toContain('No pull requests match')
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Clear filters')!
      .trigger('click')
    expect(rows()).toHaveLength(3)
  })

  it('groups by author, folds a group and remembers it', async () => {
    const { wrapper, rows, store } = await openList(LIST, { view: { grouping: { repo: 'author' } } })
    const group = wrapper.findAll('[aria-expanded="true"]').find((b) => b.text().includes('octo-dev'))!
    await group.trigger('click')
    expect(rows()).toEqual([1, 3])
    expect((store.pullView as { folded: string[] }).folded).toEqual(['repo:author:Other open:octo-dev'])
  })

  it('opens a repository from its band, and folds it with the arrow alone', async () => {
    const { wrapper, rows, openCode } = await openList(LIST, { list: { scope: 'all' }, view: { grouping: { all: 'repo' } } })
    const name = wrapper.get('a[href="/acme/shop"]')
    await name.trigger('click', { metaKey: true })
    expect(openCode).not.toHaveBeenCalled()
    await name.trigger('click')
    expect(openCode.mock.calls).toEqual([[{ page: { owner: 'acme', repo: 'shop', kind: 'root', rest: '' } }]])
    expect(rows()).toEqual([1, 2])
    await wrapper
      .findAll('[aria-expanded="true"]')
      .find((b) => b.text().includes('acme/shop'))!
      .trigger('click')
    expect(rows()).toEqual([2])
  })

  it('asks for the clicked pull request, and says the order the rows are in', async () => {
    const { wrapper, row } = await openList(LIST)
    await row(1).get('a').trigger('click')
    expect(wrapper.emitted<[PullItem]>('open')!.map(([pull]) => pull.number)).toEqual([1])
    expect(
      wrapper
        .emitted<[PullItem[]]>('order')!
        .at(-1)![0]
        .map((pull) => pull.number),
    ).toEqual([1, 2, 3])
  })

  it('reads the list again when its tab is back on screen, since a review may have changed it', async () => {
    const { wrapper, github, rows } = await openList(LIST)
    await wrapper.setProps({ active: false })
    github.pulls = LIST.slice(1)
    await wrapper.setProps({ active: true })
    await flushPromises()
    expect(rows()).toEqual([2, 3])
  })

  it('leaves a click with a modifier to the browser, for a new tab', async () => {
    const { wrapper, row } = await openList(LIST)
    const event = new MouseEvent('click', { metaKey: true, bubbles: true, cancelable: true })
    document.addEventListener('click', (e) => e.preventDefault(), { once: true })
    row(1).get('a').element.dispatchEvent(event)
    await flushPromises()
    expect(wrapper.emitted('open')).toBeUndefined()
  })

  it('draws the first rows of a long list at once and the rest when the page is idle', async () => {
    const waiting: (() => void)[] = []
    vi.stubGlobal('requestIdleCallback', (task: () => void) => waiting.push(task))
    vi.stubGlobal('cancelIdleCallback', () => undefined)
    const { rows } = await openList(Array.from({ length: 60 }, (_, i) => pullItem(i + 1)))
    expect(rows()).toHaveLength(20)
    while (waiting.length) waiting.shift()!()
    await flushPromises()
    expect(rows().length).toBeGreaterThan(20)
  })

  describe('labels', () => {
    const bug = { name: 'bug', color: 'd73a4a' }
    const checked = { name: 'checked', color: '0e8a16' }
    const option = (name: string) =>
      [...document.body.querySelectorAll<HTMLElement>('[aria-label="Labels"] [role="checkbox"]')].find(
        (o) => o.textContent!.trim() === name,
      )!
    // Each test has its own repository, since its labels are remembered for a while.
    async function openLabels(repo: string, pulls = [pullItem(1, { labels: [bug] }), pullItem(2)]) {
      const opened = await openList(
        pulls.map((pull) => ({ ...pull, repo })),
        { list: { scope: 'repo', owner: 'acme', repo } },
      )
      opened.github.labels = [checked, bug]
      return opened
    }

    it('adds and removes a label from the row, with the ones in use first', async () => {
      const { github, row } = await openLabels('one')
      await row(1).get('[aria-label="Edit the labels of #1"]').trigger('click')
      await flushPromises()
      expect([...document.body.querySelectorAll('[aria-label="Labels"] [role="checkbox"]')].map((o) => o.textContent!.trim())).toEqual([
        'bug',
        'checked',
      ])
      option('checked').click()
      option('bug').click()
      await flushPromises()
      expect(github.writes).toEqual([
        { path: '/repos/acme/one/issues/1/labels', method: 'POST', body: { labels: ['checked'] } },
        { path: '/repos/acme/one/issues/1/labels/bug', method: 'DELETE', body: undefined },
      ])
      expect(row(1).find('[aria-label="Filter by the label checked"]').exists()).toBe(true)
      expect(row(1).find('[aria-label="Filter by the label bug"]').exists()).toBe(false)
    })

    it('puts the row back and says why when GitHub refuses', async () => {
      const { github, row } = await openLabels('two')
      github.refuse = { status: 403, message: 'Resource not accessible by personal access token' }
      await row(2).get('[aria-label="Edit the labels of #2"]').trigger('click')
      await flushPromises()
      option('checked').click()
      await flushPromises()
      expect(row(2).find('[aria-label="Filter by the label checked"]').exists()).toBe(false)
      expect(document.body.querySelector('[role="alert"]')!.textContent).toContain('Your token can’t change labels here.')
    })

    it('labels every ticked row that lacks it, and creates one that is missing', async () => {
      const { wrapper, github } = await openLabels('three')
      await wrapper.get('[aria-label^="Select all"]').trigger('click')
      const button = wrapper
        .get('[aria-label="Selected pull requests"]')
        .findAll('button')
        .find((b) => b.text() === 'Labels')!
      await button.trigger('click')
      await flushPromises()
      expect(option('bug').getAttribute('aria-checked')).toBe('mixed')
      option('bug').click()
      const search = document.body.querySelector<HTMLInputElement>('[aria-label="Find a label"]')!
      search.value = 'seen'
      search.dispatchEvent(new Event('input'))
      await flushPromises()
      search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
      await flushPromises()
      expect(github.writes.map((w) => `${w.method} ${w.path}`)).toEqual([
        'POST /repos/acme/three/issues/2/labels',
        'POST /repos/acme/three/labels',
        'POST /repos/acme/three/issues/1/labels',
        'POST /repos/acme/three/issues/2/labels',
      ])
    })

    it('hides the button where you may not label', async () => {
      const { row } = await openLabels('four', [pullItem(1, { canPush: false })])
      expect(row(1).find('[aria-label="Edit the labels of #1"]').exists()).toBe(false)
    })
  })

  describe('acting on several at once', () => {
    const bodyButton = (name: string) => [...document.body.querySelectorAll('button')].find((b) => b.textContent!.trim() === name)
    const PULLS = [
      pullItem(1),
      pullItem(2, { labels: [{ name: 'bug', color: 'd73a4a' }] }),
      pullItem(3, { canPush: false, myReview: 'APPROVED' }),
      pullItem(4, { canPush: false, author: { login: 'octo-dev' } }),
    ]

    it('ticks only what you can act on, and closes it after asking', async () => {
      const { wrapper, github, row } = await openList(PULLS)
      expect(row(3).get('[role="checkbox"]').attributes('disabled')).toBeDefined()
      await wrapper.get('[aria-label^="Select all"]').trigger('click')
      expect(wrapper.get('[aria-label="Selected pull requests"]').text()).toContain('3 selected')
      bodyButton('Close')!.click()
      await flushPromises()
      expect(github.writes).toEqual([])
      const dialog = document.body.querySelector('[role="dialog"]')!
      ;[...dialog.querySelectorAll('button')].find((b) => b.textContent!.trim() === 'Close 3 pull requests')!.click()
      await flushPromises()
      expect(github.writes.map((w) => `${w.method} ${w.path}`)).toEqual([1, 2, 4].map((n) => `PATCH /repos/acme/shop/pulls/${n}`))
      expect(row(1).text()).toContain('Closed')
      expect(wrapper.find('[aria-label="Selected pull requests"]').exists()).toBe(false)
    })

    const inDialog = (name: string) =>
      [...document.body.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find(
        (b) => b.textContent!.trim().replace(/\s+/g, ' ') === name,
      )!

    it('approves with one comment on each, leaving out your own', async () => {
      const { wrapper, github } = await openList(PULLS)
      await wrapper.get('[aria-label^="Select all"]').trigger('click')
      bodyButton('Approve 2')!.click()
      await flushPromises()
      expect(document.body.querySelector('[role="dialog"]')!.textContent).toContain('1 selected can’t be approved by you')
      const comment = document.body.querySelector<HTMLTextAreaElement>('[role="dialog"] textarea')!
      comment.value = 'Looks good'
      comment.dispatchEvent(new Event('input'))
      await flushPromises()
      inDialog('Approve 2').click()
      await flushPromises()
      expect(github.writes).toEqual(
        [1, 2].map((n) => ({
          path: `/repos/acme/shop/pulls/${n}/reviews`,
          method: 'POST',
          body: { event: 'APPROVE', commit_id: pullItem(n).headSha, body: 'Looks good' },
        })),
      )
      expect(document.body.querySelector('[role="dialog"]')).toBeNull()
    })

    it('offers Merge only for the rows GitHub can merge, and says so when there are none', async () => {
      const { wrapper, row } = await openList([pullItem(1), pullItem(2, { state: { mergeState: 'CLEAN' } })])
      await row(1).get('[role="checkbox"]').trigger('click')
      const bar = () => wrapper.get('[aria-label="Selected pull requests"]')
      expect(bar().get('[title="GitHub can’t merge any of these right now"] button').attributes('disabled')).toBeDefined()
      await row(2).get('[role="checkbox"]').trigger('click')
      expect(bar().text()).toContain('Merge 1')
    })

    it('leaves out a ticked row once a filter hides it, and Escape drops the selection', async () => {
      const { wrapper, row } = await openList(PULLS)
      await row(1).get('[role="checkbox"]').trigger('click')
      await row(2).get('[role="checkbox"]').trigger('click')
      expect(wrapper.emitted('open')).toBeUndefined()
      await row(2).get('[aria-label="Filter by the label bug"]').trigger('click')
      expect(wrapper.get('[aria-label="Selected pull requests"]').text()).toContain('1 selected')
      await row(2).get('a').trigger('keydown', { key: 'Escape' })
      expect(wrapper.find('[aria-label="Selected pull requests"]').exists()).toBe(false)
    })
  })
})
