import { NEWS_KEYS, newsFor, type NewsState } from '../features/news/news'

export interface BadgeState extends NewsState {
  updateReady?: string
}

export interface Badge {
  text: string
  color: string
  title: string
}

export const BADGE_KEYS = ['updateReady', ...NEWS_KEYS] as const

// The toolbar badge is drawn by Chrome outside the page, so it takes GitHub's blue and PR Sift's amber as plain colours.
export function badgeFor(state: BadgeState, version: string): Badge | null {
  if (state.updateReady) return { text: '↑', color: '#1f6feb', title: `PR Sift ${state.updateReady} is ready` }
  const news = newsFor(state, version)
  if (news.length) return { text: 'NEW', color: '#e5a000', title: `New in PR Sift: ${news.map((item) => item.name).join(', ')}` }
  return null
}

export async function refreshBadge(): Promise<void> {
  try {
    const state = (await chrome.storage.local.get([...BADGE_KEYS])) as BadgeState
    const { version, action } = chrome.runtime.getManifest()
    const badge = badgeFor(state, version)
    await chrome.action.setBadgeText({ text: badge?.text ?? '' })
    if (badge) await chrome.action.setBadgeBackgroundColor({ color: badge.color })
    await chrome.action.setTitle({ title: badge?.title ?? action?.default_title ?? 'PR Sift' })
  } catch {
    return
  }
}
