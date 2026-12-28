import { shallowRef } from 'vue'
import { alive, onStorageKey, storageGet } from '../../lib/extension'
import { ConnectionError, type ConnectionFailure } from '../../lib/net'

interface GhResponse<T> {
  ok: boolean
  status: number
  /** Set when GitHub never answered. */
  failure?: ConnectionFailure
  retryAt?: number
  data: T & { message?: string }
}

export class GhError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** When GitHub takes the next request, if it refused this one for too many. */
    readonly retryAt?: number,
  ) {
    super(message)
  }
}

/** This page still runs the PR Sift from before an update, which can no longer reach the extension. */
export class ReloadedError extends Error {
  constructor() {
    super('PR Sift was updated. Reload this page to keep going.')
  }
}

/** GitHub's own words, without the status code in front. */
export const reason = (e: unknown) => (e instanceof Error ? e.message.replace(/^\d+: /, '') : String(e))

/** GitHub refused the saved token: it expired or was deleted. Cleared by an answer or a new token. */
export const tokenRejected = shallowRef(false)

// A merge or a review whose answer was lost may still have reached GitHub, so it is not called a failure.
const UNSURE = 'GitHub did not answer, so this may have gone through. Check the pull request on GitHub before you try again.'

export class UnsureError extends ConnectionError {}

function noAnswer(failure: ConnectionFailure, method = 'GET'): ConnectionError {
  const error = new ConnectionError(failure)
  return method === 'GET' || error.failure === 'offline' ? error : new UnsureError(failure, UNSURE)
}

export function gh<T = unknown>(path: string, method?: string, body?: unknown, accept?: string): Promise<T> {
  return new Promise((resolve, reject) => {
    if (!alive()) return reject(new ReloadedError())
    chrome.runtime.sendMessage({ type: 'gh', path, method, body, accept }, (res: GhResponse<T>) => {
      // Chrome closes the channel when it stops the background worker halfway. Its own wording says nothing to a reader.
      if (chrome.runtime.lastError) return reject(noAnswer('interrupted', method))
      if (res.failure) return reject(noAnswer(res.failure, method))
      if (res.status === 401) {
        void hasToken().then((present) => (tokenRejected.value = present))
        return reject(new GhError('401: Your GitHub token stopped working. Update it in PR Sift settings.', 401))
      }
      if (!res.ok) return reject(new GhError(`${res.status}: ${res.data?.message ?? 'request failed'}`, res.status, res.retryAt))
      tokenRejected.value = false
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
  retryAt?: number
  failure?: ConnectionFailure
}

export function backgroundText(url: string, fresh = false): Promise<TextResponse> {
  return new Promise((resolve, reject) => {
    if (!alive()) return reject(new ReloadedError())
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
    tokenRejected.value = false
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
