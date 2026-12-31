import { type OwnPage, storageGet } from '../../lib/extension'

/** Set by an update that has a page to show, until it was shown. */
export const WELCOME_DUE = 'welcomeDue'
/** The page, or true from the versions that only had the welcome. */
export type WelcomeDue = OwnPage | true

/** Asks for that page once a pull request, or a list of them, is on screen. Tabs that load behind wait until they are. */
export async function askForDueWelcome() {
  if (document.visibilityState !== 'visible') {
    document.addEventListener('visibilitychange', () => void askForDueWelcome(), { once: true })
    return
  }
  if (await storageGet<WelcomeDue>(WELCOME_DUE)) chrome.runtime.sendMessage({ type: 'welcome-due' })
}
