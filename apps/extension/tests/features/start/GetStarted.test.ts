import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, provide } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import GetStarted from '../../../src/features/start/GetStarted.vue'
import StartButton from '../../../src/features/start/StartButton.vue'
import { FRESH_START, STEP_IDS, type StartState } from '../../../src/features/start/startState'
import { settingsOpenerKey } from '../../../src/features/settings/useSettingsOpener'
import { installChrome } from '../../helpers/chrome'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})
// The last one added runs first: the page is emptied once nothing is on it any more.
enableAutoUnmount(afterEach)

function everythingShows() {
  const box = { width: 40, height: 20, top: 10, bottom: 30, left: 0, right: 40, x: 0, y: 10, toJSON: () => ({}) }
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(box)
}

type Prepare = InstanceType<typeof GetStarted>['$props']['prepare']

async function mountSteps(start?: StartState, prepare?: Prepare) {
  const fake = installChrome()
  if (start) fake.store.start = start
  const openSettings = vi.fn()
  const wrapper = mount(
    defineComponent({
      setup() {
        provide(settingsOpenerKey, openSettings)
        return () => [
          h('button', { 'data-guide': 'type' }, '.ts'),
          ...['src', 'docs'].map((path) => h('button', { 'data-guide': 'folder', 'data-guide-path': path }, path)),
          h(StartButton),
          h(GetStarted, { prepare }),
        ]
      },
    }),
    { attachTo: document.body },
  )
  await flushPromises()
  /** Saves and tells every listener, as Chrome does. */
  const save = async (value: StartState) => {
    fake.store.start = value
    for (const [listener] of fake.chrome.storage.onChanged.addListener.mock.calls) listener({ start: { newValue: value } }, 'local')
    await flushPromises()
  }
  const press = async (selector: string) => {
    await wrapper.find(selector).trigger('click')
    await flushPromises()
  }
  const list = () => wrapper.find('[data-get-started]')
  return { ...fake, wrapper, save, press, list, openSettings }
}

describe('the first steps in the review', () => {
  it('shows a new user five things to press, and nobody else', async () => {
    const { wrapper, list } = await mountSteps({ ...FRESH_START, opens: 1 })
    expect(list().exists()).toBe(true)
    expect(wrapper.findAll('[data-step]').map((b) => b.attributes('data-step'))).toEqual([...STEP_IDS])
    expect((await mountSteps({ opens: 4 })).list().exists()).toBe(false)
    expect((await mountSteps()).list().exists()).toBe(false)
  })

  it('points at the thing to press, until it was pressed', async () => {
    everythingShows()
    const { wrapper, press, save } = await mountSteps({ ...FRESH_START, opens: 1 })
    await press('[data-step="type"]')
    expect(wrapper.find('[data-guide="type"]').attributes()).toHaveProperty('data-guided')
    expect(document.querySelector('[data-start-hint]')?.textContent).toContain('Click it to see only its files')
    await save({ ...FRESH_START, opens: 1, done: ['type'] })
    expect(wrapper.find('[data-guided]').exists()).toBe(false)
    expect(wrapper.find('[role="img"]').attributes('aria-label')).toBe('1 of 5 done')
    expect(wrapper.find('[aria-current="step"]').attributes('data-step')).toBe('folder')
  })

  it('brings the files back first, then points at the folder that is safe to hide', async () => {
    everythingShows()
    const prepare = vi.fn<NonNullable<Prepare>>().mockResolvedValue('docs')
    const { wrapper, press } = await mountSteps({ ...FRESH_START, opens: 1, done: ['type'] }, prepare)
    await press('[data-step="folder"]')
    expect(prepare).toHaveBeenCalledWith('folder')
    expect(wrapper.find('[data-guided]').attributes('data-guide-path')).toBe('docs')
  })

  it('never leaves anyone waiting at a step this pull request has nothing for', async () => {
    const { press, store } = await mountSteps({ ...FRESH_START, opens: 1 })
    await press('[data-step="note"]')
    expect(document.querySelector('[data-start-hint]')?.textContent).toContain('There is no line to write on here')
    expect(store.start).toMatchObject({ done: ['note'] })
  })

  it('opens the settings for the steps that are done there, and ticks them', async () => {
    const { press, openSettings, store } = await mountSteps({ ...FRESH_START, opens: 1 })
    await press('[data-step="ai"]')
    await press('[data-step="look"]')
    expect(openSettings.mock.calls).toEqual([['ai'], ['appearance']])
    expect(store.start).toMatchObject({ done: ['ai', 'look'] })
  })

  it('lets a step be marked as done without trying it', async () => {
    const { wrapper, press, save, openSettings, store } = await mountSteps({ ...FRESH_START, opens: 1 })
    await press('[data-mark="ai"]')
    expect(openSettings).not.toHaveBeenCalled()
    expect(store.start).toMatchObject({ done: ['ai'] })
    await save({ ...FRESH_START, opens: 1, done: ['ai'] })
    expect(wrapper.find('[data-mark="ai"]').exists()).toBe(false)
    expect(wrapper.find('[data-step="ai"]').text()).toContain('Done')
  })

  it('can be skipped for good, and leaves no button behind', async () => {
    const { wrapper, press, save, list, store } = await mountSteps({ ...FRESH_START, opens: 1, done: ['look'] })
    await press('[data-skip-all]')
    expect([...((store.start as StartState).done ?? [])].sort()).toEqual([...STEP_IDS].sort())
    await save(store.start as StartState)
    expect(list().exists()).toBe(false)
    expect(wrapper.find('[data-start-button]').exists()).toBe(false)
  })

  it('shows no hint once it is skipped, even for a step that was on its way', async () => {
    everythingShows()
    let ready = (_folder?: string) => {}
    const prepare = () => new Promise<string | undefined>((resolve) => (ready = resolve))
    const { wrapper, press } = await mountSteps({ ...FRESH_START, opens: 1 }, prepare)
    await press('[data-step="folder"]')
    await press('[data-skip-all]')
    ready('docs')
    await flushPromises()
    expect(document.querySelector('[data-start-hint]')).toBeNull()
    expect(wrapper.find('[data-guided]').exists()).toBe(false)
  })

  it('waits in the top bar once it is put away, and leaves it after a few reviews', async () => {
    const { wrapper, press, save, list, store } = await mountSteps({ ...FRESH_START, opens: 1 })
    expect(wrapper.find('[data-start-button]').exists()).toBe(false)
    await press('[aria-label="Put the first steps away"]')
    expect(store.start).toMatchObject({ away: true })
    await save({ ...FRESH_START, opens: 1, away: true })
    expect(list().exists()).toBe(false)
    await press('[data-start-button]')
    expect(store.start).toMatchObject({ away: false })
    await save({ ...FRESH_START, opens: 6, away: true })
    expect(wrapper.find('[data-start-button]').exists()).toBe(false)
  })

  it('says it is done with the last step, then goes away by itself', async () => {
    const { save, list } = await mountSteps({ ...FRESH_START, opens: 1, done: ['type', 'folder', 'note', 'ai'] })
    vi.useFakeTimers()
    await save({ ...FRESH_START, opens: 1, done: [...STEP_IDS] })
    expect(list().text()).toContain('You’re all set')
    await vi.advanceTimersByTimeAsync(4100)
    expect(list().exists()).toBe(false)
  })
})
