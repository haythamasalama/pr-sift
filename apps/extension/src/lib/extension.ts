export const alive = () => Boolean(chrome.runtime?.id)

export function openOptions(section?: string) {
  if (alive()) chrome.runtime.sendMessage({ type: 'options', section })
}

export type OwnPage = 'welcome' | 'whats-new'

/** Opens one of PR Sift's own pages in a new tab. Only the service worker can, when asked from GitHub's page. */
export function openPage(page: OwnPage) {
  if (alive()) chrome.runtime.sendMessage({ type: 'page', page })
}

export async function storageGet<T>(key: string): Promise<T | undefined> {
  if (!alive()) return undefined
  try {
    const stored = (await chrome.storage.local.get(key)) as Record<string, T | undefined>
    return stored[key]
  } catch {
    return undefined
  }
}

export async function storageSet(values: Record<string, unknown>): Promise<void> {
  if (!alive()) return
  try {
    await chrome.storage.local.set(values)
  } catch {
    return
  }
}

export async function storageRemove(key: string): Promise<void> {
  if (!alive()) return
  try {
    await chrome.storage.local.remove(key)
  } catch {
    return
  }
}

export function onStorageKey<T>(key: string, callback: (value: T | undefined) => void): () => void {
  const listener = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
    if (area === 'local' && key in changes) callback(changes[key]!.newValue as T | undefined)
  }
  try {
    chrome.storage?.onChanged?.addListener(listener)
  } catch {
    return () => undefined
  }
  return () => {
    try {
      chrome.storage?.onChanged?.removeListener(listener)
    } catch {
      return
    }
  }
}

/** Calls back with the stored value now and after every change. */
export function watchStorage<T>(key: string, callback: (value: T | undefined) => void): () => void {
  let changed = false
  const stop = onStorageKey<T>(key, (value) => {
    changed = true
    callback(value)
  })
  void storageGet<T>(key).then((value) => {
    if (!changed) callback(value)
  })
  return stop
}

export function ignoreInvalidatedContext() {
  const matches = (value: unknown) => /Extension context invalidated/i.test(value instanceof Error ? value.message : String(value ?? ''))
  window.addEventListener('unhandledrejection', (e) => {
    if (matches(e.reason)) e.preventDefault()
  })
  window.addEventListener('error', (e) => {
    if (matches(e.error ?? e.message)) e.preventDefault()
  })
}
