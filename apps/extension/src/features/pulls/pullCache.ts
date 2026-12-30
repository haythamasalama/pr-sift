import type { PullListRef } from '../../lib/types'
import { pullListKey } from '../../lib/types'
import { alive } from '../../lib/extension'
import { pageViewer } from '../review/github'
import type { PullPage } from './github'

export interface CachedPulls extends PullPage {
  at: number
}

// The last few lists are kept in chrome.storage.session, like the last pull requests: memory only, readable by the
// extension alone, and gone when Chrome closes. A list opened before shows at once while a fresh copy loads.
const KEY = 'pullLists'
const MAX_LISTS = 5

type Stored = Record<string, CachedPulls>

// Two accounts in one browser see different lists.
const keyOf = (list: PullListRef) => `${pageViewer() ?? ''}:${pullListKey(list)}`

async function readAll(): Promise<Stored> {
  if (!alive()) return {}
  const { [KEY]: lists } = (await chrome.storage.session.get(KEY)) as { [KEY]?: Stored }
  return lists ?? {}
}

export async function readCachedPulls(list: PullListRef): Promise<CachedPulls | null> {
  try {
    return (await readAll())[keyOf(list)] ?? null
  } catch {
    return null
  }
}

export async function cachePulls(list: PullListRef, pulls: CachedPulls): Promise<void> {
  if (!alive()) return
  try {
    const { [keyOf(list)]: _old, ...others } = await readAll()
    const kept = Object.entries(others)
      .sort(([, a], [, b]) => b.at - a.at)
      .slice(0, MAX_LISTS - 1)
    await chrome.storage.session.set({ [KEY]: { ...Object.fromEntries(kept), [keyOf(list)]: pulls } })
  } catch {
    return
  }
}
