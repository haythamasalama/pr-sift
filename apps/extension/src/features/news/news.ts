import { unseenNews, type News } from '@pr-sift/core'
import { PULLS_URL } from '../../lib/links'
import type { Settings } from '../../lib/types'
import type { SettingsSectionId } from '../settings/sections'

export interface NewsItem extends News {
  /** Two or three words, shown after "New:". */
  name: string
  text: string
  action: { label: string; settings: SettingsSectionId } | { label: string; href: string }
  /** Whoever already uses it is not told about it. */
  known?: (settings: Pick<Settings, 'assistantAccess'>) => boolean
}

// One entry for each thing worth a look. Fixes are not listed, so an update that only fixes something stays silent.
export const NEWS: readonly NewsItem[] = [
  {
    id: 'pulls',
    since: '1.10.0',
    name: 'Your pull requests',
    text: 'All of them in one list, with what waits for you first.',
    action: { label: 'Open the list', href: PULLS_URL },
  },
  {
    id: 'ai',
    since: '1.11.0',
    name: 'Talk to your AI',
    text: 'Claude, Codex or Cursor can read the pull request you have open.',
    action: { label: 'Set it up', settings: 'ai' },
    known: (settings) => settings.assistantAccess,
  },
]

/** `from` is the version a person started from: what came later is new to them. */
export interface NewsState {
  newsFrom?: string
  newsSeen?: string[]
  /** Its card already came up by itself. */
  newsShown?: string[]
  settings?: Partial<Settings>
}

export const NEWS_KEYS = ['newsShown', 'newsFrom', 'newsSeen', 'settings'] as const

export function newsFor({ newsFrom, newsSeen, settings }: NewsState, current: string): NewsItem[] {
  const assistantAccess = settings?.assistantAccess === true
  return unseenNews(NEWS, { from: newsFrom, current, seen: newsSeen }).filter((item) => !item.known?.({ assistantAccess }))
}
