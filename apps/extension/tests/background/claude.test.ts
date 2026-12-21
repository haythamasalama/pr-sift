import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakePort, installChrome } from '../helpers/chrome'

const WORKER = '../../src/background/index.ts'
let fake: ReturnType<typeof installChrome>
let connect: (port: ReturnType<typeof fakePort>) => void

beforeEach(async () => {
  fake = installChrome()
  vi.resetModules()
  await import(/* @vite-ignore */ WORKER)
  connect = fake.chrome.runtime.onConnect.addListener.mock.calls[0]![0] as never
})

describe('Claude relay', () => {
  it('starts the native host on the first message and passes replies back', () => {
    const port = fakePort('claude')
    connect(port)
    expect(fake.chrome.runtime.connectNative).not.toHaveBeenCalled()
    port.emit({ type: 'status', id: 'a' })
    expect(fake.chrome.runtime.connectNative).toHaveBeenCalledWith('me.haythamasalama.pr_sift')
    const native = fake.natives[0]!
    expect(native.postMessage).toHaveBeenCalledWith({ type: 'status', id: 'a' })
    native.emit({ id: 'a', kind: 'status', installed: true, loggedIn: true })
    expect(port.postMessage).toHaveBeenCalledWith({ id: 'a', kind: 'status', installed: true, loggedIn: true })
    port.emit({ type: 'chat', id: 'b', prompt: 'hi' })
    expect(fake.chrome.runtime.connectNative).toHaveBeenCalledTimes(1)
  })

  it('ignores other ports, other senders and unknown messages', () => {
    const other = fakePort('something')
    connect(other)
    other.emit({ type: 'status', id: 'a' })
    const stranger = fakePort('claude')
    stranger.sender = { id: 'another-extension' }
    connect(stranger)
    stranger.emit({ type: 'status', id: 'a' })
    const port = fakePort('claude')
    connect(port)
    port.emit({ type: 'shell', id: 'x' })
    port.emit({ type: 'status' })
    expect(fake.chrome.runtime.connectNative).not.toHaveBeenCalled()
  })

  it('reports a host that stops, and stops the host when the review closes', () => {
    const port = fakePort('claude')
    connect(port)
    port.emit({ type: 'status', id: 'a' })
    const native = fake.natives[0]!
    native.drop()
    expect(port.postMessage).toHaveBeenLastCalledWith({ kind: 'disconnected', error: 'Claude Code stopped.' })
    port.emit({ type: 'status', id: 'b' })
    expect(fake.natives).toHaveLength(2)
    port.drop()
    expect(fake.natives[1]!.disconnect).toHaveBeenCalled()
  })
})
