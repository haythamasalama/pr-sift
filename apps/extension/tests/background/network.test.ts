import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installChrome } from '../helpers/chrome'

const WORKER = '../../src/background/index.ts'
const self = { id: 'test-extension' }

async function startWorker() {
  const fake = installChrome()
  vi.resetModules()
  await import(/* @vite-ignore */ WORKER)
  return { ...fake, message: fake.chrome.runtime.onMessage.addListener.mock.calls[0]![0] }
}

const silent = (_url: unknown, init: RequestInit) =>
  new Promise((_, reject) => init.signal!.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))))

describe('background requests on a poor connection', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it.each([
    ['a diff', { type: 'text', url: 'https://github.com/o/r/pull/7.diff' }],
    ['the API', { type: 'gh', path: '/user' }],
  ])('answers with the reason when %s stays silent, before Chrome stops the worker', async (_name, request) => {
    const { message, store, chrome } = await startWorker()
    store.token = 'ghp_test'
    vi.stubGlobal('fetch', vi.fn(silent))
    const send = vi.fn()
    message(request, self, send)
    await vi.advanceTimersByTimeAsync(29_000)
    expect(send).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ ok: false, failure: 'timeout' }))
    expect(chrome.runtime.getPlatformInfo).toHaveBeenCalled()
    const calls = chrome.runtime.getPlatformInfo.mock.calls.length
    await vi.advanceTimersByTimeAsync(60_000)
    expect(chrome.runtime.getPlatformInfo).toHaveBeenCalledTimes(calls)
  })

  it('still passes on what GitHub answered', async () => {
    const { message, store } = await startWorker()
    store.token = 'ghp_test'
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{"message":"Not Found"}', { status: 404 })),
    )
    const send = vi.fn()
    message({ type: 'gh', path: '/repos/o/r' }, self, send)
    await vi.advanceTimersByTimeAsync(0)
    expect(send).toHaveBeenCalledWith({ ok: false, status: 404, data: { message: 'Not Found' } })
  })

  it('passes on a file asked for as HTML as it is', async () => {
    const { message, store } = await startWorker()
    store.token = 'ghp_test'
    const fetch = vi.fn(async (_url: URL, _init: RequestInit) => new Response('<article>Shop</article>'))
    vi.stubGlobal('fetch', fetch)
    const send = vi.fn()
    const accept = 'application/vnd.github.html+json'
    message({ type: 'gh', path: '/repos/o/r/contents/README.md', accept }, self, send)
    await vi.advanceTimersByTimeAsync(0)
    expect(send).toHaveBeenCalledWith({ ok: true, status: 200, data: '<article>Shop</article>' })
    expect(fetch.mock.calls[0]![1].headers).toMatchObject({ Accept: accept })
  })
})
