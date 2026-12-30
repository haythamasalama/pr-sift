import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import LauncherButton from '../../../src/features/launcher/LauncherButton.vue'
import { PULLS_URL, SAMPLE_PR_URL } from '../../../src/lib/links'
import { installChrome } from '../../helpers/chrome'
import { seenAllBut } from '../../helpers/news'

enableAutoUnmount(afterEach)

type Props = InstanceType<typeof LauncherButton>['$props']

async function mountButton(stored: Record<string, unknown> = {}, props: Partial<Props> = {}, version = '1.11.0') {
  const fake = installChrome()
  Object.assign(fake.store, stored)
  fake.chrome.runtime.getManifest.mockReturnValue({ version, action: { default_title: 'PR Sift' } })
  const wrapper = mount(LauncherButton, { props: { place: 'pr', ...props } })
  await flushPromises()
  return {
    wrapper,
    store: fake.store,
    tip: () => wrapper.find('.launcher-tip').text(),
    press: () => wrapper.find('.launcher-button').trigger('click'),
  }
}

describe('LauncherButton', () => {
  it('says in one line what it does on each page, and opens when pressed', async () => {
    const pr = await mountButton()
    expect(pr.tip()).toBe('Filter and review these files')
    await pr.press()
    expect(pr.wrapper.emitted('open')).toHaveLength(1)
    expect((await mountButton({}, { place: 'list' })).tip()).toBe('Filter your pull requests')
  })

  it('shows the way to a pull request from any other page', async () => {
    const { wrapper, press } = await mountButton({ start: { fresh: true, opens: 0, done: [] } }, { place: 'elsewhere' })
    expect(wrapper.findAll('a').map((a) => a.attributes('href'))).toEqual([PULLS_URL, SAMPLE_PR_URL])
    await press()
    expect(wrapper.emitted('open')).toBeUndefined()
    expect(wrapper.find('.launcher-tip').attributes('data-pinned')).toBe('true')
  })

  it('marks what an update brought with a dot and its name, until it is seen', async () => {
    const news = await mountButton({ newsFrom: '1.10.0', newsSeen: seenAllBut('ai') })
    expect(news.wrapper.find('[data-launcher-dot]').exists()).toBe(true)
    expect(news.tip()).toBe('New: Talk to your AI')
    expect((await mountButton({ newsFrom: '1.10.0', newsSeen: seenAllBut() })).wrapper.find('[data-launcher-dot]').exists()).toBe(false)
  })

  it('offers to open on its own only after it was pressed twice', async () => {
    expect((await mountButton({ start: { opens: 1, done: [] } })).wrapper.find('[role="switch"]').exists()).toBe(false)
    const { wrapper, store } = await mountButton({ start: { opens: 2, done: [] } })
    await wrapper.find('[role="switch"]').trigger('click')
    await flushPromises()
    expect(store.settings).toMatchObject({ autoOpen: true })
    expect(wrapper.find('[role="switch"]').attributes('aria-checked')).toBe('true')
    const already = await mountButton({ start: { opens: 5, done: [] }, settings: { autoOpen: true } })
    expect(already.wrapper.find('[role="switch"]').exists()).toBe(false)
  })

  it('asks for a reload when Chrome replaced the extension under the page', async () => {
    const { wrapper, tip } = await mountButton({ newsFrom: '1.10.0' }, { dead: true })
    expect(wrapper.find('.launcher-button').text()).toBe('Reload PR Sift')
    expect(tip()).toBe('PR Sift was updated')
    expect(wrapper.find('[data-launcher-dot]').exists()).toBe(false)
  })
})
