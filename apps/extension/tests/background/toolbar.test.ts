import { beforeEach, describe, expect, it } from 'vitest'
import { pressIcon } from '../../src/background/toolbar'
import { installChrome } from '../helpers/chrome'

let fake: ReturnType<typeof installChrome>
beforeEach(() => {
  fake = installChrome()
})
const opened = () => fake.chrome.tabs.create.mock.calls.map(([tab]) => tab.url)

describe('a press on the toolbar icon', () => {
  it('opens the settings, whatever page it was pressed on', async () => {
    await pressIcon()
    expect(fake.chrome.runtime.openOptionsPage).toHaveBeenCalledOnce()
    expect(opened()).toEqual([])
  })

  it('opens the part with the restart button while an update waits', async () => {
    fake.store.updateReady = '1.12.0'
    await pressIcon()
    expect(opened()).toEqual(['chrome-extension://test-extension/dist/options.html#updates'])
    expect(fake.chrome.runtime.openOptionsPage).not.toHaveBeenCalled()
  })
})
