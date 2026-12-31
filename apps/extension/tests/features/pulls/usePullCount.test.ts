import { mount } from '@vue/test-utils'
import { effectScope } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import PageBox from '../../../src/features/nav/PageBox.vue'
import type { FixedTab } from '../../../src/features/nav/tabItems'
import { cachePulls } from '../../../src/features/pulls/pullCache'
import { usePullCount } from '../../../src/features/pulls/usePullCount'
import type { PullListRef } from '../../../src/lib/types'
import { installChrome } from '../../helpers/chrome'

const SHOP: PullListRef = { scope: 'repo', owner: 'acme', repo: 'shop' }
const ok = (data: unknown) => ({ ok: true, status: 200, data })
const open = (total: number) => ok({ data: { repository: { pullRequests: { totalCount: total } } } })

const scopes: ReturnType<typeof effectScope>[] = []
function counter(list: PullListRef = SHOP) {
  const scope = effectScope()
  scopes.push(scope)
  return scope.run(() => usePullCount(() => list))!
}
afterEach(() => scopes.splice(0).forEach((scope) => scope.stop()))

describe('usePullCount', () => {
  it('knows the number before the list was ever opened', async () => {
    const { chrome } = installChrome(() => open(2))
    await chrome.storage.local.set({ token: 't' })
    const pulls = counter()
    const started = pulls.start()
    expect(pulls.counting.value).toBe(true)
    await started
    expect(pulls.count.value).toBe(2)
    expect(pulls.counting.value).toBe(false)
  })

  it('shows the last known number at once, then the fresh one', async () => {
    let answer = () => {}
    const { chrome } = installChrome()
    chrome.runtime.sendMessage.mockImplementation((_message, callback) => void (answer = () => callback?.(open(4))))
    await chrome.storage.local.set({ token: 't' })
    await cachePulls(SHOP, { me: 'octo-dev', pulls: [], total: 7, at: 1 })
    const pulls = counter()
    const started = pulls.start()
    await expect.poll(() => pulls.count.value).toBe(7)
    answer()
    await started
    expect(pulls.count.value).toBe(4)
  })

  it('asks without a token too, for the pull requests of one repository', async () => {
    const { sent } = installChrome(() => ok({ total_count: 3 }))
    const pulls = counter()
    await pulls.start()
    expect(pulls.count.value).toBe(3)
    expect(decodeURIComponent(String(sent.at(-1)?.path))).toBe('/search/issues?q=repo:acme/shop is:pr is:open&per_page=1')
    const all = counter({ scope: 'all' })
    await all.start()
    expect(all.count.value).toBeUndefined()
    expect(all.counting.value).toBe(false)
  })

  it('leaves the number to the list once that has loaded', async () => {
    let answer = () => {}
    const { chrome } = installChrome()
    chrome.runtime.sendMessage.mockImplementation((_message, callback) => void (answer = () => callback?.(open(9))))
    await chrome.storage.local.set({ token: 't' })
    const pulls = counter()
    const started = pulls.start()
    await expect.poll(() => chrome.runtime.sendMessage.mock.calls.length).toBe(1)
    pulls.set(5)
    answer()
    await started
    expect(pulls.count.value).toBe(5)
  })

  it('keeps the tab without a number when GitHub does not say', async () => {
    const { chrome } = installChrome(() => ({ ok: false, status: 502, data: { message: 'Bad gateway' } }))
    await chrome.storage.local.set({ token: 't' })
    const pulls = counter()
    await pulls.start()
    expect(pulls.count.value).toBeUndefined()
    expect(pulls.counting.value).toBe(false)
  })
})

describe('PageBox', () => {
  const tab: FixedTab = { key: 'pulls', label: 'Pull requests', icon: { template: '<i />' }, href: '/acme/shop/pulls' }

  it('keeps the place of the number while it loads', async () => {
    const wrapper = mount(PageBox, { props: { tabs: [{ ...tab, counting: true }], current: 'code' } })
    expect(wrapper.find('[data-slot="skeleton"]').exists()).toBe(true)
    await wrapper.setProps({ tabs: [{ ...tab, count: 2, counting: true }] })
    expect(wrapper.find('[data-slot="skeleton"]').exists()).toBe(false)
    expect(wrapper.get('[data-count]').text()).toBe('2')
  })
})
