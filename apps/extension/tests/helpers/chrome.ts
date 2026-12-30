import { vi } from 'vitest'

type Responder = (message: { type: string; [key: string]: unknown }) => unknown

/** One end of a port. `receive` and `drop` play the other end. */
export function fakePort(name: string, sender: { id: string } = { id: 'test-extension' }) {
  const onMessage = new Set<(message: never) => void>()
  const onDisconnect = new Set<() => void>()
  return {
    name,
    sender,
    postMessage: vi.fn((_message: unknown) => {}),
    disconnect: vi.fn(),
    onMessage: { addListener: (l: (message: never) => void) => void onMessage.add(l) },
    onDisconnect: { addListener: (l: () => void) => void onDisconnect.add(l) },
    receive: (message: unknown) => onMessage.forEach((l) => l(message as never)),
    drop: () => onDisconnect.forEach((l) => l()),
  }
}
export type FakePort = ReturnType<typeof fakePort>

export function installChrome(responder: Responder = () => ({ ok: false, status: 401, data: { message: 'no token' } })) {
  const store: Record<string, unknown> = {}
  const sent: { type: string; [key: string]: unknown }[] = []

  const local = {
    get: vi.fn(async (key: string | string[] | null) => {
      if (key === null) return { ...store }
      if (typeof key === 'string') return key in store ? { [key]: store[key] } : {}
      return Object.fromEntries(key.filter((k) => k in store).map((k) => [k, store[k]]))
    }),
    set: vi.fn(async (values: Record<string, unknown>) => {
      Object.assign(store, values)
    }),
    remove: vi.fn(async (key: string | string[]) => {
      for (const k of typeof key === 'string' ? [key] : key) delete store[k]
    }),
  }

  const sessionStore: Record<string, unknown> = {}
  const session = {
    get: vi.fn(async (key: string | string[]) => {
      const keys = typeof key === 'string' ? [key] : key
      return Object.fromEntries(keys.filter((k) => k in sessionStore).map((k) => [k, structuredClone(sessionStore[k])]))
    }),
    set: vi.fn(async (values: Record<string, unknown>) => {
      Object.assign(sessionStore, structuredClone(values))
    }),
    remove: vi.fn(async (key: string | string[]) => {
      for (const k of typeof key === 'string' ? [key] : key) delete sessionStore[k]
    }),
    setAccessLevel: vi.fn(async (_options: { accessLevel: string }) => {}),
  }

  const event = <T extends (...args: never[]) => unknown>() => ({
    addListener: vi.fn((_listener: T) => {}),
    removeListener: vi.fn((_listener: T) => {}),
  })

  const chrome = {
    runtime: {
      id: 'test-extension',
      lastError: undefined,
      sendMessage: vi.fn((message: { type: string }, callback?: (response: unknown) => void) => {
        sent.push(message)
        callback?.(responder(message))
      }),
      getManifest: vi.fn(() => ({ version: '1.1.0', action: { default_title: 'PR Sift' } })),
      requestUpdateCheck: vi.fn(async (): Promise<{ status: string; version?: string }> => ({ status: 'no_update' })),
      reload: vi.fn(),
      getPlatformInfo: vi.fn(async () => ({ os: 'mac' })),
      openOptionsPage: vi.fn(async () => {}),
      getURL: vi.fn((path: string) => `chrome-extension://test-extension/${path}`),
      onMessage:
        event<
          (
            message: unknown,
            sender: { id?: string; tab?: { id?: number }; frameId?: number },
            send: (response: unknown) => void,
          ) => boolean | void
        >(),
      onUpdateAvailable: event<(details: { version: string }) => void>(),
      onInstalled: event<(details: { reason: string; previousVersion?: string }) => void>(),
      onStartup: event<() => void>(),
      onConnect: event<(port: FakePort) => void>(),
      connect: vi.fn((info: { name: string }) => fakePort(info.name)),
    },
    tabs: {
      create: vi.fn(async (_properties: { url: string }) => ({})),
      query: vi.fn(async (_query: object): Promise<{ id?: number; url?: string }[]> => []),
      update: vi.fn(async (_id: number, _properties: { url?: string }) => ({})),
      reload: vi.fn(async (_id: number) => {}),
      sendMessage: vi.fn(async (_id: number, _message: { type: string }): Promise<unknown> => null),
    },
    action: {
      onClicked: event<(tab: { id?: number; url?: string }) => void>(),
      setBadgeText: vi.fn(async (_details: { text: string }) => {}),
      setBadgeBackgroundColor: vi.fn(async (_details: { color: string }) => {}),
      getUserSettings: vi.fn(async () => ({ isOnToolbar: false })),
      setTitle: vi.fn(async (_details: { title: string }) => {}),
    },
    scripting: {
      executeScript: vi.fn(async (_injection: { target: { tabId: number; frameIds?: number[] }; files: string[] }) => []),
    },
    storage: {
      local,
      session,
      // Listeners are recorded, not called: a test that needs a change event calls the listener itself.
      onChanged: event<(changes: Record<string, { oldValue?: unknown; newValue?: unknown }>, area: string) => void>(),
    },
  }

  vi.stubGlobal('chrome', chrome)
  return { store, sessionStore, sent, chrome }
}

export function invalidateExtension() {
  const chrome = (globalThis as unknown as { chrome: { runtime: { id?: string } } }).chrome
  delete chrome.runtime.id
}
