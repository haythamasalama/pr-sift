import { createHmac } from 'node:crypto'
import { flushPromises } from '@vue/test-utils'
import { BRIDGE_PORTS } from '@pr-sift/core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { startBridge } from '../../src/background/bridge'
import { fakePort, installChrome } from '../helpers/chrome'

const KEY = 'a'.repeat(64)

class FakeSocket {
  static readonly OPEN = 1
  static all: FakeSocket[] = []
  readyState = 1
  sent: Record<string, unknown>[] = []
  onopen?: () => void
  onmessage?: (e: { data: string }) => void
  onclose?: () => void
  constructor(readonly url: string) {
    FakeSocket.all.push(this)
  }
  send(text: string) {
    this.sent.push(JSON.parse(text))
  }
  close() {
    this.readyState = 3
    this.onclose?.()
  }
  receive(message: unknown) {
    this.onmessage?.({ data: JSON.stringify(message) })
  }
}


let fake: ReturnType<typeof installChrome>

function openReview() {
  const port = fakePort('review')
  fake.chrome.runtime.onConnect.addListener.mock.calls[0]![0](port)
  port.receive({ type: 'open', pr: { owner: 'acme', repo: 'shop', number: 7 }, title: 'Move models', seen: true })
  return port
}

async function hello(socket: FakeSocket, key = KEY, give = true) {
  socket.onopen!()
  await vi.waitUntil(() => socket.sent.length)
  const { nonce } = socket.sent[0] as { nonce: string }
  socket.receive({ type: 'hello', version: 1, proof: createHmac('sha256', key).update(nonce).digest('hex'), ...(give ? { key } : {}) })
  // The proof is worked out off the main thread, which takes as long as the machine is busy.
  await vi.waitUntil(() => socket.readyState === 3 || socket.sent.some((m) => m.type === 'reviews'))
}

beforeEach(() => {
  FakeSocket.all = []
  vi.stubGlobal('WebSocket', FakeSocket)
  fake = installChrome()
  startBridge()
})
afterEach(() => vi.unstubAllGlobals())

describe('assistant bridge', () => {
  it('looks for a server only while a review asks for it', async () => {
    expect(FakeSocket.all).toHaveLength(0)
    const port = openReview()
    expect(FakeSocket.all.map((s) => s.url)).toEqual(BRIDGE_PORTS.map((p) => `ws://127.0.0.1:${p}`))
    port.drop()
    expect(FakeSocket.all.every((s) => s.readyState === 3)).toBe(true)
  })

  it('pairs with the first server and tells it which reviews are open', async () => {
    const port = openReview()
    const socket = FakeSocket.all[0]!
    await hello(socket)
    expect(fake.store.assistantKey).toBe(KEY)
    expect(fake.store.assistantLinks).toBe(1)
    expect(socket.sent.at(-1)).toMatchObject({ type: 'reviews', reviews: [{ title: 'Move models' }] })
    port.drop()
    expect(fake.store.assistantLinks).toBe(0)
  })

  it('refuses a server that does not hold the key', async () => {
    fake.store.assistantKey = KEY
    openReview()
    const socket = FakeSocket.all[0]!
    await hello(socket, 'b'.repeat(64))
    expect(socket.readyState).toBe(3)
    expect(fake.store.assistantKey).toBe(KEY)
    expect(socket.sent.some((m) => m.type === 'reviews')).toBe(false)
  })

  it('answers nothing before the server proved itself', () => {
    const port = openReview()
    const socket = FakeSocket.all[0]!
    socket.receive({ type: 'request', id: 1, review: 't1', method: 'snapshot', params: {} })
    expect(port.postMessage).not.toHaveBeenCalled()
    expect(socket.readyState).toBe(3)
  })

  it('passes a request to its review and the answer back', async () => {
    const port = openReview()
    const socket = FakeSocket.all[0]!
    await hello(socket)
    const [{ id: review }] = (socket.sent.at(-1) as { reviews: { id: string }[] }).reviews as [{ id: string }]
    socket.receive({ type: 'request', id: 5, review, method: 'undo', params: {} })
    await flushPromises()
    const asked = port.postMessage.mock.calls[0]![0] as { id: string }
    expect(asked).toMatchObject({ method: 'undo' })
    port.receive({ type: 'answer', id: asked.id, result: { restored: 2 } })
    expect(socket.sent.at(-1)).toEqual({ type: 'answer', id: 5, result: { restored: 2 } })
  })
})
