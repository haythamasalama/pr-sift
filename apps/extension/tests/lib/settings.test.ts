import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { shallowRef } from 'vue'
import type { Settings } from '../../src/lib/types'

type Listener = (changes: Record<string, chrome.storage.StorageChange>, area: string) => void

const WRITE_MS = 20
const EVENT_MS = 60

/** Storage like Chrome's: writes take a moment, and their change events arrive after that. */
function slowStorage() {
  const store: Record<string, unknown> = {}
  const listeners = new Set<Listener>()
  const writes: Partial<Settings>[] = []
  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
  const set = async (values: Record<string, unknown>) => {
    await wait(WRITE_MS)
    const changes = Object.fromEntries(Object.entries(values).map(([key, newValue]) => [key, { oldValue: store[key], newValue }]))
    Object.assign(store, values)
    writes.push(values.settings as Partial<Settings>)
    setTimeout(() => listeners.forEach((listener) => listener(changes, 'local')), EVENT_MS)
  }
  vi.stubGlobal('chrome', {
    runtime: { id: 'test' },
    storage: {
      local: { get: async (key: string) => ({ [key]: store[key] }), set },
      onChanged: { addListener: (l: Listener) => listeners.add(l), removeListener: (l: Listener) => listeners.delete(l) },
    },
  })
  return { set, writes }
}

describe('settings', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.resetModules()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  async function open() {
    const storage = slowStorage()
    const lib = await import('../../src/lib/settings')
    const settings = shallowRef<Settings>(lib.DEFAULTS)
    const diffView = lib.settingRef(settings, 'diffView')
    const seen: string[] = []
    const stop = lib.onSettingsChange((next) => {
      settings.value = next
      seen.push(next.diffView)
    })
    return { storage, diffView, seen, stop }
  }

  it('settles on the last choice when a setting changes twice quickly', async () => {
    const { storage, diffView, seen } = await open()
    diffView.value = 'split'
    await vi.advanceTimersByTimeAsync(5)
    diffView.value = 'unified'
    await vi.advanceTimersByTimeAsync(5000)
    expect(diffView.value).toBe('unified')
    expect(storage.writes.map((w) => w.diffView)).toEqual(['split', 'unified'])
    expect(new Set(seen)).toEqual(new Set(['unified']))
  })

  it('ignores a late event about a value that was already replaced', async () => {
    const { diffView, seen } = await open()
    diffView.value = 'split'
    await vi.advanceTimersByTimeAsync(WRITE_MS + 5)
    diffView.value = 'unified'
    seen.length = 0
    await vi.advanceTimersByTimeAsync(5000)
    expect(new Set(seen)).toEqual(new Set(['unified']))
  })

  it('shows a change made in another tab without writing it back', async () => {
    const { storage, diffView } = await open()
    await Promise.all([storage.set({ settings: { diffView: 'split' } }), vi.advanceTimersByTimeAsync(5000)])
    expect(diffView.value).toBe('split')
    expect(storage.writes).toHaveLength(1)
  })

  it('stops reporting changes once stopped', async () => {
    const { storage, seen, stop } = await open()
    stop()
    await Promise.all([storage.set({ settings: { diffView: 'split' } }), vi.advanceTimersByTimeAsync(5000)])
    expect(seen).toEqual([])
  })
})
