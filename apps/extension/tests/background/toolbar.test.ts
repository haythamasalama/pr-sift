import { beforeEach, describe, expect, it } from 'vitest'
import { ownPageFor, pressIcon, worksOn } from '../../src/background/toolbar'
import { FRESH_START } from '../../src/features/start/startState'
import { installChrome } from '../helpers/chrome'

const PR = 'https://github.com/o/r/pull/1/files'

let fake: ReturnType<typeof installChrome>
beforeEach(() => {
  fake = installChrome()
})
const opened = () => fake.chrome.tabs.create.mock.calls.map(([tab]) => tab.url)

describe('a press on the toolbar icon', () => {
  it('opens the review of the page it was pressed on, and nothing else', async () => {
    fake.chrome.tabs.sendMessage.mockResolvedValueOnce('opened')
    await pressIcon({ id: 3, url: PR })
    expect(fake.chrome.tabs.sendMessage).toHaveBeenCalledWith(3, { type: 'open' })
    expect(fake.chrome.tabs.reload).not.toHaveBeenCalled()
    expect(fake.chrome.runtime.openOptionsPage).not.toHaveBeenCalled()
    expect(opened()).toEqual([])
  })

  it('loads a page that has no PR Sift yet again, and asks it to open', async () => {
    fake.chrome.tabs.sendMessage.mockRejectedValueOnce(new Error('no receiver'))
    await pressIcon({ id: 3, url: PR })
    expect(fake.chrome.tabs.update).toHaveBeenCalledWith(3, { url: `${PR}#pr-sift` })
    expect(fake.chrome.tabs.reload).toHaveBeenCalledWith(3)
  })

  it.each([
    ['any other page', undefined],
    ['a review that is open already', PR],
  ])('opens the settings on %s', async (_where, url) => {
    fake.chrome.tabs.sendMessage.mockResolvedValueOnce('open')
    await pressIcon({ id: 3, url })
    expect(fake.chrome.runtime.openOptionsPage).toHaveBeenCalledOnce()
    expect(fake.chrome.tabs.reload).not.toHaveBeenCalled()
  })

  it('opens the welcome for someone who has not used PR Sift yet', async () => {
    fake.store.start = FRESH_START
    await pressIcon({ id: 3 })
    expect(opened()).toEqual(['chrome-extension://test-extension/dist/welcome.html'])
  })
})

describe('the page the icon leads to', () => {
  it.each([
    ['an update that waits for a restart', { updateReady: '1.12.0', newsFrom: '1.10.1' }, 'options.html#about'],
    ['something new and not read', { newsFrom: '1.10.1' }, 'whats-new.html'],
    ['nothing new', { newsFrom: '1.11.0', start: { fresh: true, opens: 2 } }, 'options.html'],
  ])('with %s', (_what, state, page) => {
    expect(ownPageFor(state, '1.11.0')).toBe(page)
  })

  it.each([
    [PR, true],
    ['https://github.com/pulls', true],
    ['https://github.com/o/r/pulls', true],
    ['https://github.com/o/r', false],
    ['https://gist.github.com/o/r/pull/1', false],
    ['chrome://extensions/', false],
    [undefined, false],
  ])('knows whether PR Sift works on %s: %s', (url, works) => {
    expect(worksOn(url)).toBe(works)
  })
})
