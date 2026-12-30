import { NEWS_KEYS, newsFor, type NewsState } from '../features/news/news'

export interface BadgeState extends NewsState {
  updateReady?: string
}

export const BADGE_KEYS = ['updateReady', ...NEWS_KEYS] as const

/** The icon beside the address bar has one sign, a dot: an update waits, or one brought something new. */
export const isMarked = (state: BadgeState, version: string): boolean => Boolean(state.updateReady) || newsFor(state, version).length > 0

const SIZES = [16, 32, 48]
const pictures = (name: string) => Object.fromEntries(SIZES.map((size) => [size, chrome.runtime.getURL(`icons/${name}-${size}.png`)]))

export async function refreshBadge(): Promise<void> {
  try {
    const state = (await chrome.storage.local.get([...BADGE_KEYS])) as BadgeState
    const { version, action } = chrome.runtime.getManifest()
    // The dot is part of our own picture, because Chrome lays its badge over half of the logo.
    await chrome.action.setIcon({ path: pictures(isMarked(state, version) ? 'icon-new' : 'icon') })
    // Older versions wrote a badge and a title, and Chrome may have kept them. Chrome always writes the extension's name
    // under the pointer, so a title of ours would be a second line below it.
    await chrome.action.setBadgeText({ text: '' })
    await chrome.action.setTitle({ title: action?.default_title ?? 'PR Sift' })
  } catch {
    return
  }
}
