import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { CHAPTERS } from '../../../src/features/news/everything'
import { THEME_STYLES } from '../../../src/features/appearance/useAppearance'
import { momentAt, TURN, type Act } from '../../../src/features/story/play'
import { loadScenes } from '../../../src/features/story/scenes'
import ScrollStory from '../../../src/features/story/ScrollStory.vue'
import ThemeNames from '../../../src/features/story/ThemeNames.vue'
import { CODE_ACTS } from '../../../src/features/welcome/steps'
import { installChrome } from '../../helpers/chrome'

let fake: ReturnType<typeof installChrome>
beforeEach(() => {
  fake = installChrome()
})
const ACTS = CHAPTERS.flatMap((chapter) => chapter.beats.flatMap((beat) => beat.acts))

describe('momentAt', () => {
  const acts: Act[] = [{ scene: 'a', spot: 'x' }, { scene: 'b', spot: 'search', type: { into: 'search', text: 'coupon' } }, { scene: 'c' }]

  it('goes to the place, presses it, and only then shows what the press brings', () => {
    expect(momentAt(acts, 0)).toMatchObject({ act: 0, shown: 0, way: 0, press: 0 })
    expect(momentAt(acts, 0.65)).toMatchObject({ shown: 0, way: 1 })
    expect(momentAt(acts, 0.65).press).toBeGreaterThan(0)
    expect(momentAt(acts, TURN + 0.05)).toMatchObject({ act: 0, shown: 1, press: 0 })
  })

  it('writes the words letter by letter, and takes them back the other way', () => {
    const typed = [1.2, 1.5, 1.68].map((time) => momentAt(acts, time).typed)
    expect(typed[0]).toBe('')
    expect('coupon'.startsWith(typed[1]!) && typed[1] !== '').toBe(true)
    expect(typed[2]).toBe('coupon')
  })

  it('stays on the last screen, whatever the time', () => {
    expect(momentAt(acts, 2.99)).toMatchObject({ act: 2, shown: 2 })
    expect(momentAt(acts, 40)).toMatchObject({ act: 2, shown: 2 })
  })
})

describe('the screens', () => {
  it('has every screen, and every place that is pressed on one', async () => {
    const scenes = await loadScenes()
    const missing = [...ACTS, ...CODE_ACTS].filter(({ scene, spot }) => !scenes[scene]?.html || (spot && !scenes[scene].spots[spot]))
    expect(missing).toEqual([])
  })

  it('holds nothing that could run or be fetched', async () => {
    const html = Object.values(await loadScenes())
      .map((s) => s.html)
      .join('')
    expect(html).not.toMatch(/<script|\son\w+=|(?:src|href)="(?!data:|#|\/)/i)
  })
})

describe('ScrollStory', () => {
  it('has the words of every step, and a way to each part', () => {
    const wrapper = mount(ScrollStory, { props: { chapters: CHAPTERS, dark: false }, slots: { default: '<h1>New</h1>' } })
    expect(wrapper.findAll('.story-say h2').map((h) => h.text())).toEqual(CHAPTERS.flatMap((c) => c.beats.map((b) => b.say)))
    expect(wrapper.findAll('.story-parts button').map((b) => b.text())).toEqual(CHAPTERS.map((c) => c.name))
  })
})

describe('ThemeNames', () => {
  it('shows one review cut in every theme, and dresses all of it in the one you point at without keeping it', async () => {
    const wrapper = mount(ThemeNames)
    await flushPromises()
    expect(wrapper.findAll('.wear-window .live')).toHaveLength(THEME_STYLES.length)
    expect(wrapper.find('.wear-window > .live[data-on="true"]').exists()).toBe(false)
    await wrapper.find('[data-theme-style="soft"]').trigger('pointerenter')
    expect(wrapper.findAll('.wear-window .live').map((w) => w.attributes('data-on'))).toEqual(
      THEME_STYLES.map((t) => String(t.value === 'soft')),
    )
    await wrapper.find('.wear-names').trigger('pointerleave')
    expect(wrapper.find('.wear-window > .live[data-on="true"]').exists()).toBe(false)
    expect(fake.store.settings).toBeUndefined()
  })

  it('goes from name to name with the arrow keys', async () => {
    const wrapper = mount(ThemeNames, { attachTo: document.body })
    const first = wrapper.find<HTMLButtonElement>('[data-theme-style="prsift"]')
    first.element.focus()
    await first.trigger('keydown', { key: 'ArrowDown' })
    expect((document.activeElement as HTMLElement).dataset.themeStyle).toBe(THEME_STYLES[1]!.value)
    await wrapper.find('[data-theme-style="github"]').trigger('keydown', { key: 'ArrowUp' })
    expect((document.activeElement as HTMLElement).dataset.themeStyle).toBe('prsift')
    wrapper.unmount()
  })
})
