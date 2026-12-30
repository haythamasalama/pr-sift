import { OPEN_HASH } from '../lib/links'
import { prFromPath, pullListFromPath } from '../lib/prPath'

export type PageKind = 'pr' | 'list' | null

export function pageKind(url: string | undefined): PageKind {
  if (!url || !URL.canParse(url)) return null
  const { origin, pathname } = new URL(url)
  if (origin !== 'https://github.com') return null
  if (prFromPath(pathname)) return 'pr'
  return pullListFromPath(pathname) ? 'list' : null
}

/** Shows PR Sift on the page behind the menu. A page that has no PR Sift yet is loaded again with it. */
export async function openInTab(tab: { id?: number; url?: string }): Promise<void> {
  if (tab.id === undefined || !tab.url) return
  const shown = await chrome.tabs.sendMessage(tab.id, { type: 'open' }).catch(() => false)
  if (shown) return
  const url = new URL(tab.url)
  url.hash = OPEN_HASH
  await chrome.tabs.update(tab.id, { url: url.href })
  await chrome.tabs.reload(tab.id)
}
