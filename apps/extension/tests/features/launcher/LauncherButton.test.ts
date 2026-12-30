import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import LauncherButton from '../../../src/features/launcher/LauncherButton.vue'
import { FRESH_START } from '../../../src/features/start/startState'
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
    sent: fake.sent,
    card: () => wrapper.findAll('[data-card]')[0]?.attributes('data-card'),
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

  it('tells a new user where to press, until the card is closed', async () => {
    const { wrapper, card, store } = await mountButton({ start: FRESH_START })
    expect(card()).toBe('guide')
    expect(wrapper.find('[data-card]').text()).toContain('Press PR Sift below')
    expect(wrapper.find('[data-card] .news-art').exists()).toBe(true)
    await wrapper.find('[aria-label="Close this card"]').trigger('click')
    await flushPromises()
    expect(store.start).toMatchObject({ hidden: true })
    expect((await mountButton({ start: FRESH_START }, { place: 'list' })).wrapper.text()).toContain('Open any pull request')
    expect((await mountButton({ start: store.start })).card()).toBeUndefined()
  })

  it('shows the way to a pull request from any other page', async () => {
    const { wrapper, press, card } = await mountButton({ start: { ...FRESH_START, hidden: true } }, { place: 'elsewhere' })
    expect(card()).toBeUndefined()
    await press()
    expect(card()).toBe('guide')
    expect(wrapper.findAll('a').map((a) => a.attributes('href'))).toEqual([PULLS_URL, SAMPLE_PR_URL])
    expect(wrapper.emitted('open')).toBeUndefined()
  })

  it('tells one thing at a time, the newest', async () => {
    const { wrapper } = await mountButton({ newsFrom: '1.9.0' })
    expect(wrapper.findAll('[data-card] b').map((b) => b.text())).toEqual(['Talk to your AI'])
  })

  it('explains an update in a card once, and says New until it is read', async () => {
    const { wrapper, card, press, store, sent } = await mountButton({ newsFrom: '1.10.0', newsSeen: seenAllBut('ai') })
    expect(card()).toBe('news')
    expect(wrapper.find('[data-card]').text()).toContain('Talk to your AI')
    await press()
    await flushPromises()
    expect(store.newsShown).toEqual(['ai'])
    expect(wrapper.emitted('open')).toHaveLength(1)

    const later = await mountButton({ newsFrom: '1.10.0', newsSeen: seenAllBut('ai'), newsShown: ['ai'] })
    expect(later.card()).toBeUndefined()
    expect(later.tip()).toBe('New: Talk to your AI')
    expect(later.wrapper.find('[data-launcher-new]').exists()).toBe(true)
    expect((await mountButton({ newsFrom: '1.10.0', newsSeen: seenAllBut() })).wrapper.find('[data-launcher-new]').exists()).toBe(false)
    expect(sent).toEqual([])
  })

  it('takes whoever asks to the page that lists it all', async () => {
    const { wrapper, store, sent } = await mountButton({ newsFrom: '1.10.0', newsSeen: seenAllBut('ai') })
    await wrapper.find('.launcher-action').trigger('click')
    await flushPromises()
    expect(sent).toContainEqual({ type: 'page', page: 'whats-new' })
    expect(store.newsSeen).toContain('ai')
  })

  it('offers to open on its own only after it was pressed twice', async () => {
    expect((await mountButton({ start: { opens: 1 } })).wrapper.find('[role="switch"]').exists()).toBe(false)
    const { wrapper, store } = await mountButton({ start: { opens: 2 } })
    await wrapper.find('[role="switch"]').trigger('click')
    await flushPromises()
    expect(store.settings).toMatchObject({ autoOpen: true })
    expect(wrapper.find('[role="switch"]').attributes('aria-checked')).toBe('true')
    const already = await mountButton({ start: { opens: 5 }, settings: { autoOpen: true } })
    expect(already.wrapper.find('[role="switch"]').exists()).toBe(false)
  })

  it('asks for a reload when Chrome replaced the extension under the page', async () => {
    const { wrapper, tip } = await mountButton({ newsFrom: '1.10.0' }, { dead: true })
    expect(wrapper.find('.launcher-button').text()).toBe('Reload PR Sift')
    expect(tip()).toBe('PR Sift was updated')
    expect(wrapper.find('[data-launcher-new]').exists()).toBe(false)
  })
})
