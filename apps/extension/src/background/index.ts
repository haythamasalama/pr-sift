import { compareVersions } from '@pr-sift/core'
import type { OwnPage } from '../lib/extension'
import { ConnectionError, readText } from '../lib/net'
import type { Settings } from '../lib/types'
import { FRESH_START, START_KEY } from '../features/start/startState'
import { BADGE_KEYS, refreshBadge } from './badge'
import { startBridge } from './bridge'
import { pressIcon } from './toolbar'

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
  | { type: 'page'; page: OwnPage }
  | { type: 'update-check' }
  | { type: 'apply-update' }
  | { type: 'extensions-page' }
  | { type: 'highlighter' }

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
  return { ok: res.ok, status: res.status, retryAt: res.retryAt, data: parseJson(res.text) }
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

const OWN_PAGES: readonly OwnPage[] = ['welcome', 'whats-new']
const showPage = (page: OwnPage) => chrome.tabs.create({ url: chrome.runtime.getURL(`dist/${page}.html`) })

chrome.runtime.onMessage.addListener((msg: Message, sender, send) => {
  if (sender.id !== chrome.runtime.id) return
  if (msg.type === 'options') {
    if (msg.section && /^[a-z]+$/.test(msg.section))
      void chrome.tabs.create({ url: chrome.runtime.getURL(`dist/options.html#${msg.section}`) })
    else void chrome.runtime.openOptionsPage()
    return
  }
  if (msg.type === 'page') {
    if (OWN_PAGES.includes(msg.page)) void showPage(msg.page)
    return
  }
  if (msg.type === 'apply-update') {
    chrome.runtime.reload()
    return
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

chrome.action.onClicked.addListener((tab) => void pressIcon(tab))

chrome.runtime.onUpdateAvailable.addListener((details) => {
  void chrome.storage.local.set({ updateReady: details.version })
})

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && BADGE_KEYS.some((key) => key in changes)) void refreshBadge()
})

chrome.runtime.onStartup.addListener(() => void refreshBadge())

void refreshBadge()

// Chrome adds a new extension only to pages opened after it, so the tabs already on GitHub would show no button.
async function showInOpenTabs() {
  const tabs = await chrome.tabs.query({ url: 'https://github.com/*' })
  await Promise.allSettled(
    tabs.map(({ id }) => id !== undefined && chrome.scripting.executeScript({ target: { tabId: id }, files: ['dist/content.js'] })),
  )
}

// PR Sift's own theme became the default in this version. Whoever used PR Sift before it and never chose a theme keeps the
// one they know.
const OWN_THEME_SINCE = '1.11.0'

async function keepTheme(previousVersion: string | undefined) {
  if (!previousVersion || compareVersions(previousVersion, OWN_THEME_SINCE) >= 0) return
  const { settings = {} } = (await chrome.storage.local.get('settings')) as { settings?: Partial<Settings> }
  if (!settings.themeStyle) await chrome.storage.local.set({ settings: { ...settings, themeStyle: 'github' } })
}

async function onUpdated(previousVersion: string | undefined) {
  await keepTheme(previousVersion)
  await chrome.storage.local.remove(['updateReady', 'updated'])
  const { newsFrom } = await chrome.storage.local.get('newsFrom')
  if (!newsFrom && previousVersion) await chrome.storage.local.set({ newsFrom: previousVersion })
}

chrome.runtime.onInstalled.addListener(({ reason, previousVersion }) => {
  if (reason === 'install') {
    void chrome.storage.local.set({ newsFrom: chrome.runtime.getManifest().version, [START_KEY]: FRESH_START })
    void showInOpenTabs()
    // The only page PR Sift ever opens by itself: right after the install, when nothing else says what it is or where.
    void showPage('welcome')
  }
  if (reason === 'update') void onUpdated(previousVersion)
})
