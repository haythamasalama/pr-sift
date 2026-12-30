import { newsFor } from '../features/news/news'
import { START_KEY, type StartState } from '../features/start/startState'
import { OPEN_HASH } from '../lib/links'
import { prFromPath, pullListFromPath } from '../lib/prPath'
import { BADGE_KEYS, type BadgeState } from './badge'

interface Tab {
  id?: number
  url?: string
}

/** Chrome tells the address only of the pages PR Sift may read, which are GitHub's. */
export function worksOn(url: string | undefined): boolean {
  if (!url || !URL.canParse(url)) return false
  const { origin, pathname } = new URL(url)
  return origin === 'https://github.com' && Boolean(prFromPath(pathname) ?? pullListFromPath(pathname))
}

/** Shows PR Sift on that page. False when it is there already. A page that has no PR Sift yet is loaded again with it. */
async function openInTab(id: number, address: string): Promise<boolean> {
  const answer: unknown = await chrome.tabs.sendMessage(id, { type: 'open' }).catch(() => null)
  if (answer === 'opened') return true
  if (answer === 'open') return false
  const url = new URL(address)
  url.hash = OPEN_HASH
  await chrome.tabs.update(id, { url: url.href })
  await chrome.tabs.reload(id)
  return true
}

type ToolbarState = BadgeState & { [START_KEY]?: StartState }

/** The page of PR Sift that has something for this person now. The bar on each of them leads to the rest. */
export function ownPageFor(state: ToolbarState, version: string): string {
  if (state.updateReady) return 'options.html#about'
  if (state[START_KEY]?.fresh && !state[START_KEY].opens) return 'welcome.html'
  return newsFor(state, version).length ? 'whats-new.html' : 'options.html'
}

/** The icon beside the address bar has no menu: one press opens the review, or PR Sift's own page anywhere else. */
export async function pressIcon({ id, url }: Tab): Promise<void> {
  if (id !== undefined && url && worksOn(url) && (await openInTab(id, url))) return
  const state = (await chrome.storage.local.get([...BADGE_KEYS, START_KEY])) as ToolbarState
  const page = ownPageFor(state, chrome.runtime.getManifest().version)
  if (page === 'options.html') return void (await chrome.runtime.openOptionsPage())
  await chrome.tabs.create({ url: chrome.runtime.getURL(`dist/${page}`) })
}
