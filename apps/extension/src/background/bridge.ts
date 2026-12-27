import { BRIDGE_PORTS, BRIDGE_VERSION, type BridgeReview, type ExtensionMessage, type ServerMessage } from '@pr-sift/core'
import { LINK_COUNT, LINK_KEY, REVIEW_PORT, type ReviewMessage, type ReviewRequest } from '../lib/assistantLink'

const FIRST_RETRY = 2000
const LAST_RETRY = 12_000

const hex = (bytes: ArrayBuffer | Uint8Array) =>
  [...(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, '0')).join('')

async function proofOf(key: string, nonce: string): Promise<string> {
  const encode = (text: string) => new TextEncoder().encode(text)
  const imported = await crypto.subtle.importKey('raw', encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return hex(await crypto.subtle.sign('HMAC', imported, encode(nonce)))
}

/**
 * Joins open reviews to the MCP servers running on this computer. A review only opens its port while "Connect an
 * assistant" is on, so with the setting off nothing here looks for a server or answers one.
 */
export function startBridge() {
  const reviews = new Map<string, { port: chrome.runtime.Port; review: BridgeReview | null }>()
  const sockets = new Map<number, WebSocket>()
  const linked = new Set<WebSocket>()
  // A request's id is only unique within its server, so the answer needs to know which one asked.
  const asked = new Map<string, { socket: WebSocket; id: number; review: string }>()
  let timer: ReturnType<typeof setTimeout> | undefined
  let retry = FIRST_RETRY
  let made = 0
  let pairing: Promise<unknown> = Promise.resolve()

  const showCount = () => void chrome.storage.local.set({ [LINK_COUNT]: linked.size })
  showCount()

  const send = (socket: WebSocket, message: ExtensionMessage) => {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message))
  }
  const openReviews = () => [...reviews.values()].flatMap(({ review }) => (review ? [review] : []))
  const tellReviews = () => {
    for (const socket of linked) send(socket, { type: 'reviews', reviews: openReviews() })
  }

  /** The first server gives its key. From then on only a server that holds it is trusted. */
  function trust(message: Extract<ServerMessage, { type: 'hello' }>, nonce: string): Promise<boolean> {
    const check = pairing.then(async () => {
      const stored = ((await chrome.storage.local.get(LINK_KEY)) as { [LINK_KEY]?: string })[LINK_KEY]
      const key = stored ?? message.key
      if (!key || message.version !== BRIDGE_VERSION || message.proof !== (await proofOf(key, nonce))) return false
      if (!stored) await chrome.storage.local.set({ [LINK_KEY]: key })
      return true
    })
    pairing = check.catch(() => undefined)
    return check
  }

  function connect(portNumber: number) {
    const socket = new WebSocket(`ws://127.0.0.1:${portNumber}`)
    const nonce = hex(crypto.getRandomValues(new Uint8Array(32)))
    sockets.set(portNumber, socket)
    socket.onopen = async () => {
      const paired = LINK_KEY in (await chrome.storage.local.get(LINK_KEY))
      send(socket, { type: 'hello', version: BRIDGE_VERSION, nonce, paired })
    }
    socket.onmessage = async (event) => {
      let message: ServerMessage
      try {
        message = JSON.parse(String(event.data)) as ServerMessage
      } catch {
        return socket.close()
      }
      if (message.type === 'hello') {
        if (!(await trust(message, nonce).catch(() => false))) return socket.close()
        if (socket.readyState !== WebSocket.OPEN) return
        linked.add(socket)
        showCount()
        send(socket, { type: 'reviews', reviews: openReviews() })
        return
      }
      if (!linked.has(socket)) return socket.close()
      if (message.type === 'ping') return send(socket, { type: 'pong' })
      const target = reviews.get(message.review)
      if (!target) return send(socket, { type: 'answer', id: message.id, error: 'That review was closed.' })
      const id = `r${++made}`
      asked.set(id, { socket, id: message.id, review: message.review })
      target.port.postMessage({ id, method: message.method, params: message.params } satisfies ReviewRequest)
    }
    socket.onclose = () => {
      if (sockets.get(portNumber) === socket) sockets.delete(portNumber)
      for (const [id, call] of asked) if (call.socket === socket) asked.delete(id)
      if (linked.delete(socket)) showCount()
    }
  }

  function look() {
    clearTimeout(timer)
    if (!reviews.size) return
    for (const port of BRIDGE_PORTS) if (!sockets.has(port)) connect(port)
    // Also keeps the worker running while a review waits for a server.
    void chrome.runtime.getPlatformInfo().catch(() => undefined)
    timer = setTimeout(look, retry)
    retry = Math.min(retry * 1.5, LAST_RETRY)
  }

  function lookSoon() {
    retry = FIRST_RETRY
    look()
  }

  chrome.runtime.onConnect.addListener((port) => {
    if (port.name !== REVIEW_PORT || port.sender?.id !== chrome.runtime.id) return
    const id = `t${++made}`
    const entry: { port: chrome.runtime.Port; review: BridgeReview | null } = { port, review: null }
    reviews.set(id, entry)
    port.onMessage.addListener((message: ReviewMessage) => {
      if (message.type === 'open') {
        entry.review = {
          id,
          pr: message.pr,
          title: message.title,
          seenAt: message.seen ? Date.now() : (entry.review?.seenAt ?? 0),
        }
        tellReviews()
        if (message.seen) lookSoon()
        return
      }
      const call = asked.get(message.id)
      if (!call || call.review !== id) return
      asked.delete(message.id)
      send(call.socket, { type: 'answer', id: call.id, ...(message.error ? { error: message.error } : { result: message.result ?? null }) })
    })
    port.onDisconnect.addListener(() => {
      reviews.delete(id)
      for (const [key, call] of asked) {
        if (call.review !== id) continue
        asked.delete(key)
        send(call.socket, { type: 'answer', id: call.id, error: 'That review was closed.' })
      }
      tellReviews()
      if (reviews.size) return
      clearTimeout(timer)
      for (const socket of sockets.values()) socket.close()
    })
    lookSoon()
  })
}
