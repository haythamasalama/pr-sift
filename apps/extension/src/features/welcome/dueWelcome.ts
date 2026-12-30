import { storageGet } from '../../lib/extension'

/** Set by an update from a version that had no welcome, until it was shown. */
export const WELCOME_DUE = 'welcomeDue'

/** Asks for that welcome once a pull request, or a list of them, is on screen. Tabs that load behind wait until they are. */
export async function askForDueWelcome() {
  if (document.visibilityState !== 'visible') {
    document.addEventListener('visibilitychange', () => void askForDueWelcome(), { once: true })
    return
  }
  if (await storageGet<boolean>(WELCOME_DUE)) chrome.runtime.sendMessage({ type: 'welcome-due' })
}
