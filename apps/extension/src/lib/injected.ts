import { alive } from './extension'

/** Where each part leaves what it holds. */
export const GLOBALS = { highlighter: '__prSiftHighlighter', icons: '__prSiftIcons' } as const

/**
 * A part of the extension that is built as its own file, so it is not in the script that runs on every GitHub page.
 * The background puts it into this page the first time it is needed, and it leaves what it holds on its global.
 */
export function loadPart<T>(type: keyof typeof GLOBALS): Promise<T> {
  return new Promise((resolve, reject) => {
    const global = GLOBALS[type]
    const host = globalThis as unknown as Record<string, T | undefined>
    if (host[global]) return resolve(host[global])
    if (!alive()) return reject(new Error('The extension was reloaded.'))
    const done = () => {
      const value = host[global]
      if (value) resolve(value)
      else reject(new Error(`The ${type} did not load.`))
    }
    // PR Sift's own page is not a GitHub tab. It reads its files itself.
    const file = chrome.runtime.getURL(`dist/${type}.js`)
    if (new URL(file).origin === location.origin) return void import(/* @vite-ignore */ file).then(done, reject)
    chrome.runtime.sendMessage({ type }, () => {
      if (chrome.runtime.lastError) return reject(new Error(chrome.runtime.lastError.message))
      done()
    })
  })
}
