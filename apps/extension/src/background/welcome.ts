import { compareVersions } from '@pr-sift/core'
import { NEWS } from '../features/news/news'
import { WELCOME_DUE } from '../features/welcome/dueWelcome'

// PR Sift had no welcome before this version, so whoever comes from an older one gets it too, once.
const WELCOME_SINCE = '1.11.0'

/** What to remember on an update. The welcome says it all that time, so the card above the button stays quiet. */
export const welcomeAfter = (previousVersion: string | undefined) =>
  previousVersion && compareVersions(previousVersion, WELCOME_SINCE) < 0 ? { [WELCOME_DUE]: true, newsShown: NEWS.map(({ id }) => id) } : {}

let opening = Promise.resolve()

/** Opens it beside the pull request someone is on and behind it, so it never takes them away. Once, however many tabs ask. */
export function showDueWelcome(tab: chrome.tabs.Tab | undefined) {
  // Chrome does not open an extension's own pages in a private window. It waits for a normal one.
  if (!tab || tab.incognito) return
  opening = opening
    .then(async () => {
      if (!(await chrome.storage.local.get(WELCOME_DUE))[WELCOME_DUE]) return
      await chrome.storage.local.remove(WELCOME_DUE)
      await chrome.tabs.create({
        url: chrome.runtime.getURL('dist/welcome.html#updated'),
        active: false,
        windowId: tab.windowId,
        index: tab.index + 1,
        openerTabId: tab.id,
      })
    })
    .catch(() => undefined)
}
