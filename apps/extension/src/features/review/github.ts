interface GhResponse<T> {
  ok: boolean
  status: number
  data: T & { message?: string }
}

import { alive, onStorageKey, storageGet } from '../../lib/extension'

export class GhError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

export function gh<T = unknown>(path: string, method?: string, body?: unknown, accept?: string): Promise<T> {
  return new Promise((resolve, reject) => {
    if (!alive()) return reject(new Error('The extension was reloaded. Reload this page.'))
    chrome.runtime.sendMessage({ type: 'gh', path, method, body, accept }, (res: GhResponse<T>) => {
      if (chrome.runtime.lastError) return reject(new Error(chrome.runtime.lastError.message))
      if (!res.ok) return reject(new GhError(`${res.status}: ${res.data?.message ?? 'request failed'}`, res.status))
      resolve(res.data)
    })
  })
}

interface TextResponse {
  ok: boolean
  status: number
  url: string
  text: string
  error?: string
}

export function backgroundText(url: string, fresh = false): Promise<TextResponse> {
  return new Promise((resolve, reject) => {
    if (!alive()) return reject(new Error('The extension was reloaded. Reload this page.'))
    chrome.runtime.sendMessage({ type: 'text', url, fresh }, (res: TextResponse) =>
      chrome.runtime.lastError ? reject(new Error(chrome.runtime.lastError.message)) : resolve(res),
    )
  })
}

export async function hasToken(): Promise<boolean> {
  return Boolean(await storageGet<string>('token'))
}

export function watchToken(callback: (present: boolean) => void): () => void {
  let changed = false
  const stop = onStorageKey<string>('token', (value) => {
    changed = true
    callback(Boolean(value))
  })
  void hasToken().then((present) => {
    if (!changed) callback(present)
  })
  return stop
}

/** The signed-in GitHub user as the page itself names them, for when the API can't say. */
export const pageViewer = (): string | undefined =>
  document.querySelector('meta[name="user-login"]')?.getAttribute('content')?.trim() || undefined
