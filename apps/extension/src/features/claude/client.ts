import { alive } from '../../lib/extension'

export type HostEvent =
  | { kind: 'status'; installed: boolean; loggedIn: boolean; version?: string }
  | { kind: 'login'; ok: boolean }
  | { kind: 'session'; sessionId: string }
  | { kind: 'text'; text: string }
  | { kind: 'done'; sessionId: string; isError: boolean; text: string }

export interface AskOptions {
  prompt: string
  system: string
  sessionId?: string
  model?: string
  effort?: string
}

type Listener = (event: HostEvent | { kind: 'disconnected'; error: string }) => void

/** One connection to the background, which forwards to the native host. Each request has an id; replies carry it. */
export class ClaudeClient {
  private port: chrome.runtime.Port | null = null
  private readonly listeners = new Map<string, Listener>()

  private connect(): chrome.runtime.Port {
    if (this.port) return this.port
    if (!alive()) throw new Error('PR Sift was updated. Reload the page.')
    const port = chrome.runtime.connect({ name: 'claude' })
    port.onMessage.addListener((msg: { id?: string; kind: string; error?: string }) => {
      if (msg.kind === 'disconnected') {
        // A host that cannot start, or that stopped, ends every request still waiting.
        for (const listener of [...this.listeners.values()]) listener({ kind: 'disconnected', error: msg.error ?? '' })
        this.listeners.clear()
        return
      }
      if (msg.id) this.listeners.get(msg.id)?.(msg as HostEvent)
    })
    port.onDisconnect.addListener(() => {
      if (this.port === port) this.port = null
      for (const listener of [...this.listeners.values()]) listener({ kind: 'disconnected', error: 'Lost the connection to PR Sift.' })
      this.listeners.clear()
    })
    return (this.port = port)
  }

  private request(message: Record<string, unknown>, listener: Listener): string {
    const id = crypto.randomUUID()
    this.listeners.set(id, listener)
    try {
      this.connect().postMessage({ ...message, id })
    } catch (e) {
      this.listeners.delete(id)
      listener({ kind: 'disconnected', error: e instanceof Error ? e.message : String(e) })
    }
    return id
  }

  private once<K extends HostEvent['kind']>(
    type: string,
    kind: K,
  ): Promise<Extract<HostEvent, { kind: K }> | { kind: 'disconnected'; error: string }> {
    return new Promise((resolve) => {
      const id = this.request({ type }, (event) => {
        if (event.kind !== kind && event.kind !== 'disconnected') return
        this.listeners.delete(id)
        resolve(event as Extract<HostEvent, { kind: K }> | { kind: 'disconnected'; error: string })
      })
    })
  }

  status = () => this.once('status', 'status')
  login = () => this.once('login', 'login')

  ask(options: AskOptions, onEvent: Listener): () => void {
    const id = this.request({ type: 'chat', ...options }, (event) => {
      if (event.kind === 'done' || event.kind === 'disconnected') this.listeners.delete(id)
      onEvent(event)
    })
    return () => {
      try {
        this.port?.postMessage({ type: 'cancel', id: crypto.randomUUID(), target: id })
      } catch {
        return
      }
    }
  }

  close() {
    this.port?.disconnect()
    this.port = null
    this.listeners.clear()
  }
}
