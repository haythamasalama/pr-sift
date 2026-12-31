import { existsSync } from 'node:fs'
import { parseChangelog } from '@pr-sift/core'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import changelog from '../../../../../CHANGELOG.md?raw'
import NewsPage from '../../../src/features/news/NewsPage.vue'
import { RELEASES } from '../../../src/features/news/releases'
import { LATEST, STORIES } from '../../../src/features/news/stories'
import { STEPS } from '../../../src/features/welcome/steps'
import { installChrome } from '../../helpers/chrome'

enableAutoUnmount(afterEach)

let fake: ReturnType<typeof installChrome>
beforeEach(() => {
  fake = installChrome()
  fake.store.newsFrom = '1.9.0'
  fake.chrome.runtime.getManifest.mockReturnValue({ version: '1.10.0', action: { default_title: 'PR Sift' } })
  location.hash = ''
})

describe('What’s new page', () => {
  it('opens on the newest version, with the earlier ones a press away, and clears the marks', async () => {
    const wrapper = mount(NewsPage)
    await flushPromises()
    expect(wrapper.find('h1').text()).toBe(LATEST.title)
    expect(wrapper.findAll('.fresh-end nav a').map((a) => a.attributes('href'))).toEqual([
      ...STORIES.map((s) => `#${s.version}`),
      '#changelog',
    ])
    expect(fake.store.newsSeen).toEqual(['pulls'])
  })

  it('keeps the page of an earlier version, and says where each thing is', async () => {
    for (const story of STORIES) {
      location.hash = `#${story.version}`
      const wrapper = mount(NewsPage)
      await flushPromises()
      expect(wrapper.find('h1').text()).toBe(story.title)
      expect(wrapper.findAll('.news-where').map((w) => w.text())).toEqual(story.features.map((f) => `Where to find it${f.where}`))
    }
  })

  it('shows every version in the changelog, and which one is installed', async () => {
    location.hash = '#changelog'
    const wrapper = mount(NewsPage)
    await flushPromises()
    expect(wrapper.findAll('.log-release')).toHaveLength(RELEASES.length)
    const mine = wrapper.find('[id="v1.10.0"]')
    expect(mine.find('.log-when').text()).toBe('1.10.0 December 30 You have this one')
    expect(wrapper.findAll('.log-when i')).toHaveLength(1)
  })

  it('goes from one to the other by its address', async () => {
    const wrapper = mount(NewsPage)
    location.hash = '#changelog'
    window.dispatchEvent(new Event('hashchange'))
    await flushPromises()
    expect(wrapper.find('h1').text()).toBe('Changelog')
  })
})

describe('the changelog in short', () => {
  it('has every released version of CHANGELOG.md, newest first', () => {
    const released = parseChangelog(changelog).filter((r) => r.date)
    const short = RELEASES.map((r) => r.version)
    expect(short.filter((v) => released.some((r) => r.version === v))).toEqual(released.map((r) => r.version))
    // One more at most: the version being made.
    expect(short.length - released.length).toBeLessThanOrEqual(1)
  })

  it('has the film and the still of everything that is shown', () => {
    const clips = [
      ...STEPS.map((s) => s.id).filter((id) => id !== 'looks' && id !== 'code'),
      ...STORIES.flatMap((s) => s.features.map((f) => f.clip)),
      ...RELEASES.flatMap((r) => (r.clip ? [r.clip] : [])),
    ]
    const missing = [...new Set(clips)].filter(
      (id) =>
        !['light', 'dark'].every((t) => existsSync(`../../media/clips/${id}-${t}.webm`) && existsSync(`src/assets/stills/${id}-${t}.webp`)),
    )
    expect(missing).toEqual([])
  })
})
