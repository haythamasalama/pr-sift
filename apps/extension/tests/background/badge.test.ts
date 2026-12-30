import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { badgeFor } from '../../src/background/badge'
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
    lastText: () => action.setBadgeText.mock.calls.at(-1)?.[0].text,
    lastColor: () => action.setBadgeBackgroundColor.mock.calls.at(-1)?.[0].color,
    lastTitle: () => action.setTitle.mock.calls.at(-1)?.[0].title,
  }
}

describe('badgeFor', () => {
  it('shows an arrow in GitHub blue while a downloaded update waits for a restart', () => {
    expect(badgeFor({ updateReady: '1.2.0', newsFrom: '1.0.0' }, '1.11.0')).toEqual({
      text: '↑',
      color: '#1f6feb',
      title: 'PR Sift 1.2.0 is ready',
    })
  })

  it('names what an update brought, until it is seen', () => {
    expect(badgeFor({ newsFrom: '1.10.0', newsSeen: seenAllBut('ai') }, '1.11.0')).toEqual({
      text: 'NEW',
      color: '#e5a000',
      title: 'New in PR Sift: Talk to your AI',
    })
    expect(badgeFor({ newsFrom: '1.10.0', newsSeen: seenAllBut() }, '1.11.0')).toBeNull()
  })

  it('stays silent for a new install and for an update that only fixes things', () => {
    expect(badgeFor({ newsFrom: '1.11.0' }, '1.11.0')).toBeNull()
    expect(badgeFor({ newsFrom: '1.11.0' }, '1.11.1')).toBeNull()
    expect(badgeFor({}, '1.11.0')).toBeNull()
  })
})

describe('background badge', () => {
  it('sets the badge when the worker starts', async () => {
    const worker = await startWorker({ updateReady: '1.2.0' })
    expect(worker.lastText()).toBe('↑')
    expect(worker.lastColor()).toBe('#1f6feb')
    expect(worker.lastTitle()).toBe('PR Sift 1.2.0 is ready')
  })

  it('clears the badge and restores the default title when there is no update', async () => {
    const worker = await startWorker()
    expect(worker.lastText()).toBe('')
    expect(worker.action.setBadgeBackgroundColor).not.toHaveBeenCalled()
    expect(worker.lastTitle()).toBe('PR Sift')
  })

  it('follows storage changes to the update keys and ignores the rest', async () => {
    const worker = await startWorker()
    const calls = () => worker.action.setBadgeText.mock.calls.length
    const before = calls()

    worker.changed({ 'viewed2:o/r#1': { newValue: {} } }, 'local')
    worker.changed({ updateReady: { newValue: '1.2.0' } }, 'sync')
    await flushPromises()
    expect(calls()).toBe(before)

    worker.chrome.runtime.getManifest.mockReturnValue({ version: '1.11.0', action: { default_title: 'PR Sift' } })
    worker.store.newsFrom = '1.10.0'
    worker.changed({ newsFrom: { newValue: '1.10.0' } }, 'local')
    await flushPromises()
    expect(worker.lastText()).toBe('NEW')
    expect(worker.lastColor()).toBe('#e5a000')

    worker.store.newsSeen = seenAllBut()
    worker.changed({ newsSeen: { newValue: seenAllBut() } }, 'local')
    await flushPromises()
    expect(worker.lastText()).toBe('')
  })

  it('checks again when the browser starts', async () => {
    const worker = await startWorker()
    worker.store.updateReady = '1.3.0'
    worker.startup()
    await flushPromises()
    expect(worker.lastText()).toBe('↑')
  })
})
