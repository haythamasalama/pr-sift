import { existsSync } from 'node:fs'
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { isMarked } from '../../src/background/badge'
import { installChrome } from '../helpers/chrome'
import { seenAllBut } from '../helpers/news'

const WORKER = '../../src/background/index.ts'

async function startWorker(stored: Record<string, unknown> = {}) {
  const fake = installChrome()
  Object.assign(fake.store, stored)
  vi.resetModules()
  await import(/* @vite-ignore */ WORKER)
  await flushPromises()
  const { action, runtime, storage } = fake.chrome
  return {
    ...fake,
    action,
    changed: storage.onChanged.addListener.mock.calls[0]![0],
    startup: runtime.onStartup.addListener.mock.calls[0]![0],
    lastIcon: () => action.setIcon.mock.calls.at(-1)?.[0].path[32]?.split('/').pop(),
    lastText: () => action.setBadgeText.mock.calls.at(-1)?.[0].text,
    lastTitle: () => action.setTitle.mock.calls.at(-1)?.[0].title,
  }
}

describe('isMarked', () => {
  it('marks the icon while a downloaded update waits for a restart', () => {
    expect(isMarked({ updateReady: '1.2.0' }, '1.11.0')).toBe(true)
  })

  it('says that an update brought something, until it is seen', () => {
    expect(isMarked({ newsFrom: '1.10.0', newsSeen: seenAllBut('ai') }, '1.11.0')).toBe(true)
    expect(isMarked({ newsFrom: '1.10.0', newsSeen: seenAllBut() }, '1.11.0')).toBe(false)
  })

  it('stays silent for a new install and for an update that only fixes things', () => {
    expect(isMarked({ newsFrom: '1.11.0' }, '1.11.0')).toBe(false)
    expect(isMarked({ newsFrom: '1.11.0' }, '1.11.1')).toBe(false)
    expect(isMarked({}, '1.11.0')).toBe(false)
  })
})

describe('the toolbar icon', () => {
  it('carries the dot when the worker starts, and never a badge over the logo', async () => {
    const worker = await startWorker({ updateReady: '1.2.0' })
    expect(worker.lastIcon()).toBe('icon-new-32.png')
    expect(worker.lastText()).toBe('')
    // Only Chrome's own line under the pointer, with nothing of ours below it.
    expect(worker.lastTitle()).toBe('PR Sift')
  })

  it('uses pictures that ship with the extension', async () => {
    const worker = await startWorker({ updateReady: '1.2.0' })
    worker.store.updateReady = undefined
    worker.startup()
    await flushPromises()
    const paths = worker.action.setIcon.mock.calls.flatMap(([{ path }]) => Object.values(path))
    expect(paths).toHaveLength(6)
    for (const path of paths) expect(existsSync(new URL(path).pathname.replace(/^\//, '')), path).toBe(true)
  })

  it('is the plain logo with the default title when there is nothing to say', async () => {
    const worker = await startWorker()
    expect(worker.lastIcon()).toBe('icon-32.png')
    expect(worker.lastText()).toBe('')
    expect(worker.lastTitle()).toBe('PR Sift')
  })

  it('follows storage changes to the update keys and ignores the rest', async () => {
    const worker = await startWorker()
    const calls = () => worker.action.setIcon.mock.calls.length
    const before = calls()

    worker.changed({ 'viewed2:o/r#1': { newValue: {} } }, 'local')
    worker.changed({ updateReady: { newValue: '1.2.0' } }, 'sync')
    await flushPromises()
    expect(calls()).toBe(before)

    worker.chrome.runtime.getManifest.mockReturnValue({ version: '1.11.0', action: { default_title: 'PR Sift' } })
    worker.store.newsFrom = '1.10.0'
    worker.changed({ newsFrom: { newValue: '1.10.0' } }, 'local')
    await flushPromises()
    expect(worker.lastIcon()).toBe('icon-new-32.png')

    worker.store.newsSeen = seenAllBut()
    worker.changed({ newsSeen: { newValue: seenAllBut() } }, 'local')
    await flushPromises()
    expect(worker.lastIcon()).toBe('icon-32.png')
  })

  it('checks again when the browser starts', async () => {
    const worker = await startWorker()
    worker.store.updateReady = '1.3.0'
    worker.startup()
    await flushPromises()
    expect(worker.lastIcon()).toBe('icon-new-32.png')
  })
})
