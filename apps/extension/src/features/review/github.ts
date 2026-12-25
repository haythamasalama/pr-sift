import { alive, onStorageKey, storageGet } from '../../lib/extension'
import { ConnectionError, type ConnectionFailure } from '../../lib/net'

interface GhResponse<T> {
  ok: boolean
  status: number
  /** Set when GitHub never answered. */
  failure?: ConnectionFailure
  data: T & { message?: string }
}

export class GhError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

// A merge or a review whose answer was lost may still have reached GitHub, so it is not called a failure.
const UNSURE = 'GitHub did not answer, so this may have gone through. Check the pull request on GitHub before you try again.'

function noAnswer(failure: ConnectionFailure, method = 'GET'): ConnectionError {
  const error = new ConnectionError(failure)
  return method === 'GET' || error.failure === 'offline' ? error : new ConnectionError(failure, UNSURE)
}

export function gh<T = unknown>(path: string, method?: string, body?: unknown, accept?: string): Promise<T> {
  return new Promise((resolve, reject) => {
    if (!alive()) return reject(new Error('The extension was reloaded. Reload this page.'))
    chrome.runtime.sendMessage({ type: 'gh', path, method, body, accept }, (res: GhResponse<T>) => {
      // Chrome closes the channel when it stops the background worker halfway. Its own wording says nothing to a reader.
      if (chrome.runtime.lastError) return reject(noAnswer('interrupted', method))
      if (res.failure) return reject(noAnswer(res.failure, method))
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
  failure?: ConnectionFailure
}

export function backgroundText(url: string, fresh = false): Promise<TextResponse> {
  return new Promise((resolve, reject) => {
    if (!alive()) return reject(new Error('The extension was reloaded. Reload this page.'))
    chrome.runtime.sendMessage({ type: 'text', url, fresh }, (res: TextResponse) => {
      if (chrome.runtime.lastError) return reject(new ConnectionError('interrupted'))
      if (res.failure) return reject(new ConnectionError(res.failure))
      resolve(res)
    })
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
