import { ConnectionError, readText } from '../lib/net'
import { BADGE_KEYS, refreshBadge } from './badge'
import { startBridge } from './bridge'

interface ApiMessage {
  type: 'gh'
  path: string
  method?: string
  body?: unknown
  accept?: string
}

interface TextMessage {
  type: 'text'
  url: string
  /** Skip the browser cache, so a check for new pushes sees the current diff. */
  fresh?: boolean
}

type Message =
  | ApiMessage
  | TextMessage
  | { type: 'options'; section?: string }
  | { type: 'update-check' }
  | { type: 'apply-update' }
  | { type: 'handoff' }
  | { type: 'extensions-page' }
  | { type: 'highlighter' }

// After a pull request page hands itself to PR Sift for desktop, its tab closes once the app comes to the front
// (Chrome loses focus to another app). If that doesn't happen soon, for example when the app isn't installed
// or the browser's "Open PR Sift?" prompt was dismissed, the tab stays.
const HANDOFF_WAIT_MS = 20_000

function closeWhenAppOpens(tabId: number, send: (result: { closed: boolean }) => void) {
  const finish = (closed: boolean) => {
    chrome.windows.onFocusChanged.removeListener(onFocus)
    clearTimeout(timer)
    send({ closed })
  }
  const onFocus = (windowId: number) => {
    if (windowId !== chrome.windows.WINDOW_ID_NONE) return
    void chrome.tabs.remove(tabId).catch(() => {})
    finish(true)
  }
  chrome.windows.onFocusChanged.addListener(onFocus)
  const timer = setTimeout(() => finish(false), HANDOFF_WAIT_MS)
}

// The review keeps its last few pull requests in session storage, which content scripts can only read once allowed.
void chrome.storage.session.setAccessLevel?.({ accessLevel: 'TRUSTED_AND_UNTRUSTED_CONTEXTS' }).catch(() => undefined)

// highlight.js is loaded into a page only when a review there needs colours, into the extension's isolated world.
async function injectHighlighter(sender: chrome.runtime.MessageSender) {
  const tabId = sender.tab?.id
  if (tabId === undefined) return { ok: false }
  await chrome.scripting.executeScript({ target: { tabId, frameIds: [sender.frameId ?? 0] }, files: ['dist/highlighter.js'] })
  return { ok: true }
}

// A large diff on a slow connection can take longer than the 30 quiet seconds after which Chrome stops the worker, which
// would drop the download halfway. Calling an extension API now and then keeps the worker running until it is done.
const KEEP_AWAKE_MS = 20_000
async function keepAwake(task: Promise<unknown>): Promise<unknown> {
  const timer = setInterval(() => void chrome.runtime.getPlatformInfo().catch(() => undefined), KEEP_AWAKE_MS)
  try {
    return await task
  } finally {
    clearInterval(timer)
  }
}

const noAnswer = (e: unknown) => ({
  ok: false,
  status: 0,
  failure: e instanceof ConnectionError ? e.failure : undefined,
  data: { message: e instanceof Error ? e.message : String(e) },
})

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

async function api(msg: ApiMessage) {
  const { token } = (await chrome.storage.local.get('token')) as { token?: string }
  if (!token) return { ok: false, status: 401, data: { message: 'No token set in the extension options.' } }
  const url = new URL(msg.path, 'https://api.github.com')
  if (url.origin !== 'https://api.github.com') return { ok: false, status: 400, data: { message: 'Invalid API path.' } }
  const res = await readText(url, {
    method: msg.method ?? 'GET',
    // GitHub marks API answers cacheable for 60 s; revalidate so a new review or merge state shows at once.
    cache: 'no-cache',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: msg.accept && ACCEPT.test(msg.accept) ? msg.accept : 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(msg.body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: msg.body ? JSON.stringify(msg.body) : undefined,
  })
  return { ok: res.ok, status: res.status, data: parseJson(res.text) }
}

const ACCEPT = /^application\/vnd\.github(\.[a-z-]+)?\+json$/

async function checkForUpdate() {
  try {
    const { status, version } = await chrome.runtime.requestUpdateCheck()
    return { status, version }
  } catch {
    return { status: 'error' }
  }
}

const READABLE_ORIGINS = ['https://github.com', 'https://patch-diff.githubusercontent.com']

async function fetchText(url: string, fresh = false) {
  if (!READABLE_ORIGINS.includes(new URL(url).origin)) return { ok: false, status: 400, url, text: '', error: 'Origin not allowed' }
  try {
    return await readText(url, { credentials: 'include', cache: fresh ? 'no-store' : 'default' })
  } catch (e) {
    return { ...noAnswer(e), url, text: '', error: String(e) }
  }
}

chrome.runtime.onMessage.addListener((msg: Message, sender, send) => {
  if (sender.id !== chrome.runtime.id) return
  if (msg.type === 'options') {
    if (msg.section && /^[a-z]+$/.test(msg.section))
      void chrome.tabs.create({ url: chrome.runtime.getURL(`dist/options.html#${msg.section}`) })
    else void chrome.runtime.openOptionsPage()
    return
  }
  if (msg.type === 'apply-update') {
    chrome.runtime.reload()
    return
  }
  if (msg.type === 'handoff') {
    if (sender.tab?.id === undefined) return
    closeWhenAppOpens(sender.tab.id, send)
    return true
  }
  if (msg.type === 'extensions-page') {
    void chrome.tabs.create({ url: 'chrome://extensions/' })
    return
  }
  if (msg.type === 'update-check') {
    void checkForUpdate().then(send)
    return true
  }
  if (msg.type === 'highlighter') {
    injectHighlighter(sender).then(send, (e: unknown) => send({ ok: false, error: String(e) }))
    return true
  }
  const task = msg.type === 'gh' ? api(msg) : msg.type === 'text' ? fetchText(msg.url, msg.fresh) : null
  if (!task) return
  keepAwake(task).then(send, (e: unknown) => send(noAnswer(e)))
  return true
})

startBridge()

chrome.action.onClicked.addListener(() => {
  void chrome.runtime.openOptionsPage()
})

chrome.runtime.onUpdateAvailable.addListener((details) => {
  void chrome.storage.local.set({ updateReady: details.version })
})

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && BADGE_KEYS.some((key) => key in changes)) void refreshBadge()
})

chrome.runtime.onStartup.addListener(() => void refreshBadge())

void refreshBadge()

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason !== 'update') return
  void chrome.storage.local.remove('updateReady')
  const version = chrome.runtime.getManifest().version
  // Reloading an unpacked build also reports an update, with the version unchanged.
  if (details.previousVersion !== version) void chrome.storage.local.set({ updated: { version, previous: details.previousVersion } })
})
