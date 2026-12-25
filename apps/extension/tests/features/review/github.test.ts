import { describe, expect, it, vi } from 'vitest'
import { gh, watchToken } from '../../../src/features/review/github'
import { installChrome } from '../../helpers/chrome'

describe('watchToken', () => {
  it('reports the stored token, then every change to it', async () => {
    const { chrome, store } = installChrome()
    store.token = 'ghp_old'
    const listeners: ((changes: Record<string, { newValue?: unknown }>, area: string) => void)[] = []
    Object.assign(chrome.storage, {
      onChanged: { addListener: (l: (typeof listeners)[number]) => listeners.push(l), removeListener: vi.fn() },
    })
    const seen: boolean[] = []
    watchToken((present) => seen.push(present))
    await vi.waitFor(() => expect(seen).toEqual([true]))

    for (const l of listeners) l({ token: { newValue: '' } }, 'local')
    for (const l of listeners) l({ token: { newValue: 'ghp_new' } }, 'local')
    expect(seen).toEqual([true, false, true])
  })
})

describe('gh without an answer', () => {
  const lost = () => installChrome(() => ({ ok: false, status: 0, failure: 'timeout', data: {} }))

  it('says a read took too long', async () => {
    lost()
    await expect(gh('/user')).rejects.toMatchObject({ failure: 'timeout', message: expect.stringContaining('took too long') })
  })

  it('does not claim a merge failed when its answer was lost', async () => {
    lost()
    await expect(gh('/repos/o/r/pulls/7/merge', 'PUT', {})).rejects.toThrow(/may have gone through/)
  })
})
