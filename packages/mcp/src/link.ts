import type { IncomingMessage } from 'node:http'
import { WebSocketServer, type WebSocket } from 'ws'
import {
  BRIDGE_PORTS,
  BRIDGE_VERSION,
  type BridgeMethod,
  type BridgeMethods,
  type BridgeReview,
  type ExtensionMessage,
  type ServerMessage,
} from '@pr-sift/core'
import { proofOf } from './key'

/** Something the person can act on, passed to the assistant as it is. */
export class LinkError extends Error {}

interface Connection {
  socket: WebSocket
  reviews: BridgeReview[]
}

export interface OpenReview extends BridgeReview {
  connection: Connection
}

export interface LinkOptions {
  key: string
  ports?: number[]
  /** How long a call waits for the extension, which looks for new servers every few seconds. */
  waitMs?: number
  answerMs?: number
}

const PING_MS = 20_000
const MAX_MESSAGE = 64 * 1024 * 1024

export const NOT_CONNECTED =
  'No review is connected. Ask the person to open the pull request in PR Sift, and to turn on "Connect an assistant" in PR Sift settings, AI tab.'

// A web page can also reach a port on this computer. Only a browser extension carries this origin, and a page cannot fake it.
export const fromExtension = (req: Pick<IncomingMessage, 'headers'>) =>
  /^(?:chrome-extension|moz-extension):\/\/[\w-]+$/.test(req.headers.origin ?? '') && /^127\.0\.0\.1:\d+$/.test(req.headers.host ?? '')

export async function openLink({ key, ports = BRIDGE_PORTS, waitMs = 16_000, answerMs = 60_000 }: LinkOptions) {
  const connections = new Set<Connection>()
  const pending = new Map<number, { connection: Connection; resolve: (value: unknown) => void; reject: (e: Error) => void }>()
  const waiting = new Set<() => void>()
  let nextId = 1

  const server = await listen(ports)
  const send = (socket: WebSocket, message: ServerMessage) => socket.send(JSON.stringify(message))

  server.on('connection', (socket) => {
    const connection: Connection = { socket, reviews: [] }
    socket.on('error', () => socket.terminate())
    socket.on('message', (data) => {
      let message: ExtensionMessage
      try {
        message = JSON.parse(String(data)) as ExtensionMessage
      } catch {
        return socket.close()
      }
      if (message.type === 'hello') {
        send(socket, {
          type: 'hello',
          version: BRIDGE_VERSION,
          proof: proofOf(key, String(message.nonce)),
          ...(message.paired ? {} : { key }),
        })
      } else if (message.type === 'reviews') {
        connection.reviews = message.reviews
        connections.add(connection)
        if (message.reviews.length) for (const wake of waiting) wake()
      } else if (message.type === 'answer') {
        const call = pending.get(message.id)
        if (!call || call.connection !== connection) return
        pending.delete(message.id)
        if (message.error === undefined) call.resolve(message.result)
        else call.reject(new LinkError(message.error))
      }
    })
    socket.on('close', () => {
      connections.delete(connection)
      for (const [id, call] of pending) {
        if (call.connection !== connection) continue
        pending.delete(id)
        call.reject(new LinkError('The review closed before it answered. Try again.'))
      }
    })
  })

  // Chrome stops an extension's worker after 30 quiet seconds, which would drop the connection.
  const ping = setInterval(() => {
    for (const { socket } of connections) send(socket, { type: 'ping' })
  }, PING_MS)
  ping.unref()

  const open = (): OpenReview[] =>
    [...connections].flatMap((connection) => connection.reviews.map((r) => ({ ...r, connection }))).sort((a, b) => b.seenAt - a.seenAt)

  async function reviews(): Promise<OpenReview[]> {
    if (!open().length) {
      await new Promise<void>((resolve) => {
        const done = () => {
          clearTimeout(timer)
          waiting.delete(done)
          resolve()
        }
        const timer = setTimeout(done, waitMs)
        waiting.add(done)
      })
    }
    return open()
  }

  /** The review in front, or the one named as `owner/repo#12`, `#12` or its address. */
  async function find(name?: string): Promise<OpenReview> {
    const all = await reviews()
    if (!all.length) throw new LinkError(NOT_CONNECTED)
    if (!name) return all[0]!
    const wanted = /^(?:https:\/\/github\.com\/)?(?:([\w.-]+)\/([\w.-]+?))?(?:#|\/pull\/|^)(\d+)(?:[/?#].*)?$/.exec(name.trim())
    const found =
      wanted &&
      all.find(
        ({ pr }) =>
          pr.number === Number(wanted[3]) &&
          (!wanted[1] || `${pr.owner}/${pr.repo}`.toLowerCase() === `${wanted[1]}/${wanted[2]}`.toLowerCase()),
      )
    if (found) return found
    const list = all.map(({ pr }) => `${pr.owner}/${pr.repo}#${pr.number}`).join(', ')
    throw new LinkError(`${name} is not open in PR Sift. Open now: ${list}.`)
  }

  function ask<M extends BridgeMethod>(review: OpenReview, method: M, params: BridgeMethods[M]['params']) {
    return new Promise<BridgeMethods[M]['result']>((resolve, reject) => {
      const id = nextId++
      const timer = setTimeout(() => {
        pending.delete(id)
        reject(new LinkError('PR Sift did not answer in time. Ask the person to check the review tab.'))
      }, answerMs)
      const settle =
        <T>(done: (value: T) => void) =>
        (value: T) => {
          clearTimeout(timer)
          done(value)
        }
      pending.set(id, {
        connection: review.connection,
        resolve: settle(resolve as (value: unknown) => void),
        reject: settle(reject),
      })
      send(review.connection.socket, { type: 'request', id, review: review.id, method, params })
    })
  }

  function close() {
    clearInterval(ping)
    for (const socket of server.clients) socket.terminate()
    server.close()
  }

  return { port: (server.address() as { port: number }).port, reviews, find, ask, close }
}

export type Link = Awaited<ReturnType<typeof openLink>>

async function listen(ports: number[]): Promise<WebSocketServer> {
  for (const port of ports) {
    const server = new WebSocketServer({
      host: '127.0.0.1',
      port,
      maxPayload: MAX_MESSAGE,
      verifyClient: ({ req }: { req: IncomingMessage }) => fromExtension(req),
    })
    try {
      await new Promise<void>((resolve, reject) => {
        server.once('listening', resolve)
        server.once('error', reject)
      })
      return server
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EADDRINUSE') throw e
    }
  }
  throw new LinkError(`Ports ${ports[0]} to ${ports.at(-1)} are all in use. Close an assistant session you no longer need.`)
}
