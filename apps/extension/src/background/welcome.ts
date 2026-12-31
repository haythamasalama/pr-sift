import { compareVersions } from '@pr-sift/core'
import { NEWS } from '../features/news/news'
import { WELCOME_DUE, type WelcomeDue } from '../features/welcome/dueWelcome'

// PR Sift had no welcome before this version, so whoever comes from an older one gets it too, once.
const WELCOME_SINCE = '1.11.0'
// The newest version that looks and works differently enough to be shown to everyone who has it, once.
const SHOWN_SINCE = '1.12.0'

const PAGES: Record<'welcome' | 'whats-new', string> = { welcome: 'welcome.html#updated', 'whats-new': 'whats-new.html#new' }

/** What to remember on an update. The page says it all that time, so the card above the button stays quiet. */
export function welcomeAfter(previousVersion: string | undefined, current: string): Record<string, unknown> {
  const from = (version: string) =>
    previousVersion && compareVersions(previousVersion, version) < 0 && compareVersions(current, version) >= 0
  const page: WelcomeDue | '' = from(WELCOME_SINCE) ? 'welcome' : from(SHOWN_SINCE) ? 'whats-new' : ''
  return page ? { [WELCOME_DUE]: page, newsShown: NEWS.map(({ id }) => id) } : {}
}

let opening = Promise.resolve()

/** Opens it beside the pull request someone is on and behind it, so it never takes them away. Once, however many tabs ask. */
export function showDueWelcome(tab: chrome.tabs.Tab | undefined) {
  // Chrome does not open an extension's own pages in a private window. It waits for a normal one.
  if (!tab || tab.incognito) return
  opening = opening
    .then(async () => {
      const due = (await chrome.storage.local.get(WELCOME_DUE))[WELCOME_DUE] as WelcomeDue | undefined
      if (!due) return
      await chrome.storage.local.remove(WELCOME_DUE)
      await chrome.tabs.create({
        url: chrome.runtime.getURL(`dist/${PAGES[due === true ? 'welcome' : due]}`),
        active: false,
        windowId: tab.windowId,
        index: tab.index + 1,
        openerTabId: tab.id,
      })
    })
    .catch(() => undefined)
}
