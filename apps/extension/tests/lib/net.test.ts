import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ConnectionError, readText } from '../../src/lib/net'

const encoder = new TextEncoder()

/** A fetch that streams `chunks`, one every `every` ms, and stops when it is aborted. It never ends after `stopAt` chunks. */
function streaming(chunks: Uint8Array[], every: number, stopAt = Infinity) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init: RequestInit) => {
      let i = 0
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          init.signal!.addEventListener('abort', () => controller.error(new DOMException('aborted', 'AbortError')))
          const timer = setInterval(() => {
            if (init.signal!.aborted || i >= stopAt) return clearInterval(timer)
            controller.enqueue(chunks[i++]!)
            if (i === chunks.length) {
              clearInterval(timer)
              controller.close()
            }
          }, every)
        },
      })
      return new Response(body)
    }),
  )
}

const settle = (task: Promise<unknown>) =>
  task.then(
    (value) => value,
    (e: unknown) => e,
  )

describe('readText', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('lets a slow download finish however long it takes, as long as something keeps arriving', async () => {
    streaming(
      ['a', 'b', 'c', 'd', 'e'].map((c) => encoder.encode(c)),
      20_000,
    )
    const result = settle(readText('/x'))
    await vi.advanceTimersByTimeAsync(101_000)
    expect(await result).toMatchObject({ ok: true, text: 'abcde' })
  })

  it('gives up when the download goes quiet halfway', async () => {
    streaming(
      ['a', 'b', 'c'].map((c) => encoder.encode(c)),
      1000,
      2,
    )
    const result = settle(readText('/x'))
    await vi.advanceTimersByTimeAsync(28_000)
    expect(await result).toMatchObject({ failure: 'timeout' })
  })

  it('gives up before Chrome would stop the worker when nothing answers at all', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_, reject) => init.signal!.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))),
      ),
    )
    const result = settle(readText('/x'))
    await vi.advanceTimersByTimeAsync(29_000)
    expect(await result).toMatchObject({ failure: 'timeout' })
  })

  it('keeps characters whole when a chunk ends in the middle of one', async () => {
    const bytes = encoder.encode('مرحبا')
    streaming([bytes.slice(0, 3), bytes.slice(3)], 10)
    const result = settle(readText('/x'))
    await vi.advanceTimersByTimeAsync(100)
    expect(await result).toMatchObject({ text: 'مرحبا' })
  })

  it('tells a lost internet connection from GitHub being out of reach', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch')
      }),
    )
    expect(await settle(readText('/x'))).toMatchObject({ failure: 'network' })
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    const error = await settle(readText('/x'))
    expect(error).toBeInstanceOf(ConnectionError)
    expect(error).toMatchObject({ failure: 'offline', message: 'No internet connection.' })
  })
})
