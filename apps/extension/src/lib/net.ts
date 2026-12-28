export type ConnectionFailure = 'offline' | 'timeout' | 'network' | 'interrupted'

const MESSAGES: Record<ConnectionFailure, string> = {
  offline: 'No internet connection.',
  timeout: 'GitHub took too long to answer. Your connection may be slow.',
  network: 'Could not reach GitHub. Check your internet connection.',
  interrupted: 'The connection to GitHub was interrupted. Try again.',
}

/** The request never got an answer, as opposed to GitHub answering with an error. */
export class ConnectionError extends Error {
  readonly failure: ConnectionFailure

  constructor(failure: ConnectionFailure, message?: string) {
    // A failed request while the browser knows it is offline has one reason, whichever way it failed.
    const actual = navigator.onLine === false ? 'offline' : failure
    super(message ?? MESSAGES[actual])
    this.failure = actual
  }
}

/** Chrome stops a service worker whose fetch waits 30 seconds for an answer, so give up before that and say why. */
export const STALL_MS = 25_000

interface Answer {
  ok: boolean
  status: number
  url: string
  /** When GitHub, having refused for too many requests, takes the next one. */
  retryAt?: number
}

export type TextResult = Answer & { text: string }

function retryAt(headers: Headers): number | undefined {
  const seconds = Number(headers.get('retry-after'))
  if (seconds > 0) return Date.now() + seconds * 1000
  const reset = Number(headers.get('x-ratelimit-reset'))
  return headers.get('x-ratelimit-remaining') === '0' && reset > 0 ? reset * 1000 : undefined
}

/**
 * Reads an answer piece by piece. The limit is on silence, not on the whole download: a slow connection that keeps
 * sending is left to finish, and one that stops sending fails instead of waiting forever.
 */
async function read(
  url: string | URL,
  init: RequestInit,
  stallMs: number,
  take: (chunk: Uint8Array<ArrayBuffer>) => void,
): Promise<Answer> {
  const controller = new AbortController()
  let stalled = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const heard = () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      stalled = true
      controller.abort()
    }, stallMs)
  }
  heard()
  try {
    const res = await fetch(url, { ...init, signal: controller.signal })
    heard()
    if (res.body) {
      const reader = res.body.getReader()
      for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
        heard()
        take(chunk.value)
      }
    }
    return { ok: res.ok, status: res.status, url: res.url, ...(res.ok ? {} : { retryAt: retryAt(res.headers) }) }
  } catch {
    throw new ConnectionError(stalled ? 'timeout' : 'network')
  } finally {
    clearTimeout(timer)
  }
}

export async function readText(url: string | URL, init: RequestInit = {}, stallMs = STALL_MS): Promise<TextResult> {
  const decoder = new TextDecoder()
  let text = ''
  const answer = await read(url, init, stallMs, (chunk) => (text += decoder.decode(chunk, { stream: true })))
  return { ...answer, text: text + decoder.decode() }
}

export async function readBytes(url: string | URL, init: RequestInit = {}): Promise<Answer & { bytes: Uint8Array<ArrayBuffer>[] }> {
  const bytes: Uint8Array<ArrayBuffer>[] = []
  const answer = await read(url, init, STALL_MS, (chunk) => bytes.push(chunk))
  return { ...answer, bytes }
}
