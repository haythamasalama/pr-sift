import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { DIFF, TITLE } from '../../../tools/capture/demo-pr.mjs'
import { INSTALL_URL } from './content.mjs'
import { FILES as CODE, LABELS, MARKDOWN, PULLS } from './demo-repo.mjs'

// The content script finds the pull request in the path, so the demo lives at /demo/<repo>/pull/<number>.
const DEMO_PR = { owner: 'demo', repo: 'storefront', number: 482 }
const PR_BASE = `/${DEMO_PR.owner}/${DEMO_PR.repo}/pull/${DEMO_PR.number}`
export const DEMO_URL = `${PR_BASE}/files/`

const FILES = [...DIFF.matchAll(/^diff --git a\/\S+ b\/(\S+)$/gm)].map((m) => m[1])

const DESCRIPTION = `<h2 dir="auto">Summary</h2>
<ul dir="auto">
<li><strong>Invoices</strong> now include usage lines from <code>UsageMeter</code>, priced with the account's plan.</li>
<li>The business portal lists invoices per period, with a PDF download.</li>
<li>Totals are rounded to the currency's precision.</li>
</ul>
<h2 dir="auto">How to test</h2>
<ul class="contains-task-list">
<li class="task-list-item"><input type="checkbox" class="task-list-item-checkbox" checked disabled> <code>php artisan test --filter=Billing</code></li>
<li class="task-list-item"><input type="checkbox" class="task-list-item-checkbox" disabled> Open an invoice for a metered plan and check the usage lines</li>
</ul>`

const PAGE_DATA = {
  payload: {
    pullRequestsLayoutRoute: {
      pullRequest: {
        title: TITLE,
        author: { login: 'haythamasalama' },
        baseBranch: 'main',
        headBranch: 'feat/usage-invoices',
        commitsCount: 4,
        state: 'OPEN',
      },
    },
  },
}

const commit = (message, name, email, login) => ({ commit: { message, author: { name, email } }, author: { login } })
const me = { login: 'haythamasalama' }
const person = (login) => ({ login })
const reviewComment = (id, path, line, user, body, hoursAgo, extra = {}) => ({
  id,
  path,
  line,
  side: 'RIGHT',
  body_html: body,
  hoursAgo,
  html_url: '#',
  user,
  ...extra,
})

const API = {
  repo: DEMO_PR,
  code: CODE,
  markdown: MARKDOWN,
  labels: LABELS,
  pulls: PULLS,
  viewer: { login: 'you' },
  pull: {
    title: TITLE,
    body: '',
    comments: 2,
    review_comments: 4,
    commits: 4,
    mergeable_state: 'clean',
    user: me,
    head: { sha: 'a1b2c3d', label: 'haythamasalama:feat/usage-invoices' },
  },
  issueComments: [
    { id: 701, body_html: "<p>Thanks! I'll review the billing part today.</p>", hoursAgo: 30, html_url: '#', user: person('taylor') },
    {
      id: 702,
      body_html: '<p>Rebased on <code>main</code> and fixed the totals rounding.</p>',
      hoursAgo: 5,
      html_url: '#',
      user: me,
    },
  ],
  reviews: [{ id: 801, state: 'APPROVED', body_html: '<p>Looks good to me.</p>', hoursAgo: 3, html_url: '#', user: person('lee-park') }],
  comments: [
    reviewComment(
      901,
      'src/Domain/Billing/Actions/GenerateInvoice.php',
      33,
      person('taylor'),
      '<p>Should the currency come from the plan instead of the account? A plan change mid-period would bill in the old currency.</p>',
      26,
    ),
    reviewComment(
      902,
      'src/Domain/Billing/Actions/GenerateInvoice.php',
      33,
      me,
      "<p>Plans don't have a currency yet, so the account is the source for now. I'll note it in <code>docs/billing/usage.md</code>.</p>",
      20,
      { in_reply_to_id: 901 },
    ),
    reviewComment(
      903,
      'src/Domain/Billing/Actions/GenerateInvoice.php',
      65,
      person('kim-dev'),
      '<p><code>roundTo</code> should round half up for invoices. Can you add a test for <code>0.005</code>?</p>',
      8,
    ),
    reviewComment(
      904,
      'src/Presentation/Business/Controllers/InvoiceController.php',
      31,
      person('lee-park'),
      '<p>Paginate here, a business can have thousands of invoices.</p>',
      6,
      { start_line: 27 },
    ),
  ],
  commits: [
    commit(
      'feat(billing): add usage lines to invoices\n\nCo-Authored-By: Claude <noreply@anthropic.com>',
      'Haytham A. Salama',
      'haytham@storefront.dev',
      'haythamasalama',
    ),
    commit('feat(billing): list invoices in the business portal', 'Taylor', 'taylor@storefront.dev', 'taylor'),
    commit(
      'fix(billing): round totals to the currency precision\n\nCo-authored-by: Codex <codex@openai.com>',
      'Haytham A. Salama',
      'haytham@storefront.dev',
      'haythamasalama',
    ),
    commit('test(billing): cover month-end usage totals', 'Haytham A. Salama', 'haytham@storefront.dev', 'haythamasalama'),
  ],
}

const NOTES = [
  {
    id: 'n1',
    file: 'src/Domain/Billing/Actions/GenerateInvoice.php',
    side: 'new',
    startLine: 20,
    line: 22,
    lineText: '->merge($this->usage->linesFor($account, $period));',
    quote: '',
    text: 'Usage lines are merged after subscriptions. Check that plan discounts still apply to both.',
    createdAt: 1,
  },
  {
    id: 'n2',
    file: 'src/Presentation/Business/Controllers/InvoiceController.php',
    side: 'new',
    line: 23,
    lineText: "if (! auth()->user()->can('billing.invoices.index')) {",
    quote: "auth()->user()->can('billing.invoices.index')",
    text: 'Use the InvoicePolicy here, like OrderController does, instead of an inline permission check.',
    createdAt: 2,
  },
]

const SEED = {
  token: 'demo',
  settings: { autoOpen: true, themeStyle: 'prsift' },
  autoOpenTipDismissed: true,
  mcpTipShown: true,
  seenNew: ['auto-open', 'co-authors', 'saved-filters', 'updates'],
  [`notes:${DEMO_PR.owner}/${DEMO_PR.repo}#${DEMO_PR.number}`]: NOTES,
}

// Stands in for the extension's chrome.* APIs inside the page. Storage lives in memory, so every load starts from the
// same example, and GitHub calls are answered from the fixtures above and in demo-repo.mjs. Nothing leaves the browser.
function chromeShim({ seed, api, version, installUrl, ext }) {
  // The demo is one component on the website, so only the install link may leave it.
  const leaves = (href) => new URL(href, location.href).origin !== location.origin
  const allowed = (href) => href.startsWith(installUrl)
  const open = window.open.bind(window)
  window.open = (url, ...rest) => (url && allowed(String(url)) ? open(url, ...rest) : null)
  document.addEventListener(
    'click',
    (event) => {
      const link = event.composedPath().find((el) => el instanceof HTMLAnchorElement)
      if (link && (link.target === '_blank' || leaves(link.href)) && !allowed(link.href)) event.preventDefault()
    },
    true,
  )
  // The website keeps the review open and leaves the token to the installed extension. Full screen, closing goes back.
  const embedded = window.top !== window
  const leave = () => (history.length > 1 ? history.back() : location.assign('/#try'))
  const asksForToken = (button) => ['Connect GitHub', 'Change token', 'Update token'].includes(button.textContent.trim())
  const closesReview = (button) => button.getAttribute('aria-label') === 'Close' && !!button.closest('header')
  const stop = (event) => {
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  const guard = (event) => {
    const button = event.composedPath().find((el) => el instanceof HTMLButtonElement)
    if (!button) return
    if (asksForToken(button)) stop(event)
    else if (closesReview(button)) {
      stop(event)
      if (!embedded && (event.type === 'click' || event.type === 'keydown')) leave()
    }
  }
  for (const type of ['pointerdown', 'mousedown', 'click']) window.addEventListener(type, guard, true)
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape') {
        if (['Enter', ' ', 'ArrowDown'].includes(event.key)) guard(event)
        return
      }
      const root = document.getElementById('pr-sift-host')?.shadowRoot
      if (root?.querySelector('[role="dialog"], [role="menu"]')) return
      stop(event)
      if (!embedded) leave()
    },
    true,
  )
  const css = embedded ? 'header button[aria-label="Close"] { display: none !important; }' : ''
  const decorate = () => {
    const host = document.getElementById('pr-sift-host')
    if (!host) return false
    const style = document.createElement('style')
    style.textContent = css
    host.shadowRoot.append(style)
    return true
  }
  new MutationObserver((_, observer) => decorate() && observer.disconnect()).observe(document.documentElement, {
    childList: true,
    subtree: true,
  })
  let site = null
  try {
    site = localStorage.getItem('theme')
  } catch {
    // Private windows can refuse storage; the demo follows the system theme then.
  }
  let store = structuredClone(seed)
  store.settings = { ...store.settings, theme: site === 'light' || site === 'dark' ? site : 'system' }
  const listeners = new Set()
  const emit = (changes) => listeners.forEach((l) => l(changes, 'local'))
  const write = (next) => {
    const changes = {}
    for (const k of new Set([...Object.keys(store), ...Object.keys(next)]))
      if (JSON.stringify(store[k]) !== JSON.stringify(next[k])) changes[k] = { oldValue: store[k], newValue: next[k] }
    store = next
    if (Object.keys(changes).length) emit(changes)
  }
  // The light and dark button of the site around the demo.
  addEventListener('storage', (event) => {
    if (event.key !== 'theme' && event.key !== null) return
    const picked = event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : null
    document.documentElement.dataset.colorMode = picked ?? 'auto'
    write({ ...store, settings: { ...store.settings, theme: picked ?? 'system' } })
  })
  const ago = (hours) => new Date(Date.now() - hours * 3600_000).toISOString()
  const dated = (items, field) => items.map(({ hoursAgo, ...item }) => ({ ...item, [field]: ago(hoursAgo) }))
  const local = {
    get: async (key) => {
      if (typeof key === 'string') return key in store ? { [key]: structuredClone(store[key]) } : {}
      if (Array.isArray(key)) return Object.fromEntries(key.filter((k) => k in store).map((k) => [k, structuredClone(store[k])]))
      return structuredClone(store)
    },
    set: async (values) => write({ ...store, ...structuredClone(values) }),
    remove: async (key) => {
      const next = { ...store }
      for (const k of [key].flat()) delete next[k]
      write(next)
    },
  }
  // The repository of the demo. What a visitor changes is kept in `store`, so it lasts until the page loads again.
  const place = `/${api.repo.owner}/${api.repo.repo}`
  const COMMIT = 'c0de'.repeat(10)
  const has = (list, number) => (store[list] ?? []).includes(number)
  const openPulls = () => api.pulls.filter((pull) => !has('demo:closed', pull.number))
  const countLines = (diff, sign) => diff.split('\n').filter((line) => line[0] === sign && !line.startsWith(sign.repeat(3))).length
  const labelsOf = (pull) => store['demo:labels']?.[pull.number] ?? pull.labels
  const listed = (pull) => {
    const approved = has('demo:approved', pull.number)
    return {
      number: pull.number,
      title: pull.title,
      url: `https://github.com${place}/pull/${pull.number}`,
      isDraft: false,
      isCrossRepository: false,
      updatedAt: ago(pull.hoursAgo),
      reviewDecision: approved ? 'APPROVED' : (pull.decision ?? 'REVIEW_REQUIRED'),
      headRefName: pull.branch,
      headRefOid: String(pull.number).padEnd(40, 'a'),
      baseRefName: 'main',
      additions: countLines(pull.diff, '+'),
      deletions: countLines(pull.diff, '-'),
      viewerLatestReview: approved ? { state: 'APPROVED' } : null,
      repository: { name: api.repo.repo, viewerPermission: 'WRITE', owner: { login: api.repo.owner } },
      author: { login: pull.author },
      labels: { nodes: labelsOf(pull).map((name) => ({ name, color: api.labels[name] ?? '8b949e' })) },
      comments: { totalCount: pull.comments },
      mergeable: 'MERGEABLE',
      mergeStateStatus: approved ? 'CLEAN' : (pull.merge ?? 'BLOCKED'),
      commits: { nodes: [{ commit: { statusCheckRollup: { state: pull.checks ?? 'SUCCESS' } } }] },
    }
  }
  const lists = () => {
    const page = (pulls) => ({
      nodes: pulls.map(listed),
      totalCount: pulls.length,
      issueCount: pulls.length,
      pageInfo: { hasNextPage: false, endCursor: null },
    })
    const waits = (pull) => pull.asked && !has('demo:approved', pull.number)
    return {
      viewer: api.viewer,
      repository: { pullRequests: page(openPulls()) },
      waiting: page(openPulls().filter(waits)),
      mine: page(openPulls().filter((pull) => !waits(pull))),
    }
  }
  const base64 = (text) => btoa(String.fromCharCode(...new TextEncoder().encode(text)))
  const branches = () => ['main', ...openPulls().map((pull) => pull.branch)]
  const readRepository = (path, m) => {
    if (path === '/user') return api.viewer
    if (path === '/search/issues') return { total_count: openPulls().length }
    if (path === '/search/code') {
      const words = /"(.*?)"/.exec(decodeURIComponent(m.path))?.[1].toLowerCase() ?? ''
      const items = Object.keys(api.code).filter((file) => api.code[file].toLowerCase().includes(words))
      return { total_count: items.length, items: items.map((file) => ({ path: file })) }
    }
    if (!path.startsWith(`/repos${place}`)) return undefined
    const rest = decodeURIComponent(path.slice(`/repos${place}`.length))
    const after = (start) => (rest.startsWith(start) ? rest.slice(start.length) : undefined)
    if (!rest) return { default_branch: 'main', allow_squash_merge: true, permissions: { push: true } }
    if (rest === '/labels') return Object.entries(api.labels).map(([name, color]) => ({ name, color }))
    if (rest === '/branches') return branches().map((name) => ({ name }))
    if (rest === '/commits') return [{ sha: COMMIT }]
    if (after('/git/matching-refs/tags/') !== undefined) return []
    const branch = after('/git/matching-refs/heads/')
    if (branch !== undefined)
      return branches().flatMap((name) => (name.startsWith(branch) ? { ref: `refs/heads/${name}`, object: { sha: COMMIT } } : []))
    if (after('/git/trees/'))
      return {
        truncated: false,
        tree: Object.entries(api.code).map(([file, text], i) => ({
          path: file,
          type: 'blob',
          sha: `${i}`.padStart(40, 'f'),
          size: text.length,
        })),
      }
    const file = after('/contents/')
    if (file && m.accept?.includes('html')) return api.markdown[file]
    if (file && file in api.code) return { encoding: 'base64', content: base64(api.code[file]) }
    return undefined
  }
  const ok = (data, status = 200) => ({ ok: true, status, data })
  const gh = (m) => {
    if (!store.token) return { ok: false, status: 401, data: { message: 'No token set in the extension options.' } }
    const path = m.path.split('?')[0]
    const method = m.method ?? 'GET'
    if (path === '/graphql') return ok({ data: lists() })
    const read = method === 'GET' ? readRepository(path, m) : undefined
    if (read !== undefined) return ok(read)

    const number = Number(/\/(?:pulls|issues)\/(\d+)/.exec(path)?.[1])
    const pull = api.pulls.find((one) => one.number === number)
    if (!pull) return ok({})
    // The conversation belongs to the pull request the demo opens. The others have none.
    const main = number === api.repo.number
    const add = (list) => write({ ...store, [list]: [...new Set([...(store[list] ?? []), number])] })
    const reviews = store[`demo:reviews:${number}`] ?? (main ? dated(api.reviews, 'submitted_at') : [])
    if (method === 'PUT' && path.endsWith('/merge')) {
      add('demo:closed')
      return ok({ sha: '9f8e7d6c5b4a', merged: true })
    }
    if (method === 'PATCH') {
      if (m.body?.state === 'closed') add('demo:closed')
      return ok({})
    }
    if (method === 'POST' && path.endsWith('/reviews')) {
      const state = { APPROVE: 'APPROVED', REQUEST_CHANGES: 'CHANGES_REQUESTED', COMMENT: 'COMMENTED' }[m.body.event]
      const text = String(m.body.body ?? '').replace(/[<>&]/g, '')
      const review = {
        id: Date.now(),
        state,
        body_html: text ? `<p>${text}</p>` : '',
        submitted_at: ago(0),
        html_url: '#',
        user: api.viewer,
      }
      write({ ...store, [`demo:reviews:${number}`]: [...reviews, review] })
      if (state === 'APPROVED') add('demo:approved')
      return ok(review)
    }
    if (path.includes('/labels')) {
      const removed = decodeURIComponent(/\/labels\/(.+)$/.exec(path)?.[1] ?? '')
      const names = [...labelsOf(pull).filter((name) => name !== removed), ...(m.body?.labels ?? [])]
      if (method !== 'GET') write({ ...store, 'demo:labels': { ...store['demo:labels'], [number]: [...new Set(names)] } })
      return ok([])
    }
    if (path.endsWith('/reviews')) return ok(reviews)
    if (path.includes('/issues/')) return ok(main ? dated(api.issueComments, 'created_at') : [])
    if (method === 'POST' && path.endsWith('/comments')) return ok({ html_url: '#' }, 201)
    if (path.endsWith('/comments')) return ok(main ? dated(api.comments, 'created_at') : [])
    if (path.endsWith('/commits')) return ok(main ? api.commits : [])
    const clean = main || pull.merge === 'CLEAN' || has('demo:approved', number)
    return ok({
      ...api.pull,
      ...(main ? {} : { title: pull.title, comments: pull.comments, review_comments: 0, commits: 1, user: { login: pull.author } }),
      state: 'open',
      mergeable_state: clean ? 'clean' : 'blocked',
      head: { sha: String(number).padEnd(40, 'a'), ref: pull.branch, label: `${api.repo.owner}:${pull.branch}` },
      base: { ref: 'main', sha: COMMIT },
      labels: labelsOf(pull).map((name) => ({ name, color: api.labels[name] ?? '8b949e' })),
    })
  }
  // The review reads the diff and the whole files from github.com's own pages, which are this site's pages here.
  const fetchPage = window.fetch.bind(window)
  window.fetch = async (url, init) => {
    const path = decodeURIComponent(new URL(url, location.href).pathname)
    const [, page, number] = /\/pull\/((\d+)(?:\/.*|\.diff)?)$/.exec(path) ?? []
    // The page of the pull request on screen is a real one of this site.
    if (!path.startsWith(place) || (Number(number) === api.repo.number && page !== `${number}.diff`)) return fetchPage(url, init)
    const pull = api.pulls.find((one) => one.number === Number(number))
    const text = pull
      ? page.endsWith('.diff')
        ? pull.diff
        : `<h1 class="js-issue-title">${pull.title}</h1>`
      : api.code[/\/raw\/[^/]+\/(.+)$/.exec(path)?.[1]]
    return new Response(text ?? '', { status: text === undefined ? 404 : 200 })
  }
  const respond = (m) => {
    if (m.type === 'gh') return gh(m)
    if (m.type === 'options') {
      window.open(installUrl, '_blank', 'noopener')
      return undefined
    }
    if (m.type === 'update-check') return { status: 'no_update' }
    return { ok: false, status: 0, url: '', text: '', error: 'Not available in the demo' }
  }
  const event = () => ({ addListener() {}, removeListener() {} })
  window.chrome = {
    runtime: {
      id: 'pr-sift-demo',
      lastError: undefined,
      getManifest: () => ({ version }),
      // The code colors and the file icons are files of their own, and the extension reads them once it needs them.
      getURL: (file) => `${location.origin}${ext}${file.replace('dist/', '')}`,
      sendMessage: (m, cb) => {
        const res = respond(m)
        if (cb) setTimeout(() => cb(res), 120)
      },
      openOptionsPage: () => window.open(installUrl, '_blank', 'noopener'),
      requestUpdateCheck: async () => ({ status: 'no_update' }),
      reload: () => location.reload(),
      onMessage: event(),
      onUpdateAvailable: event(),
      onInstalled: event(),
      onStartup: event(),
    },
    storage: { local, onChanged: { addListener: (l) => listeners.add(l), removeListener: (l) => listeners.delete(l) } },
  }
}

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

const pullPage = ({ shim, ext }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<!-- A made-up owner has no picture on GitHub, and the site loads nothing from other hosts. -->
<meta http-equiv="Content-Security-Policy" content="img-src 'self' data: blob:">
<title>${esc(TITLE)} · Pull Request #${DEMO_PR.number} · ${DEMO_PR.owner}/${DEMO_PR.repo}</title>
<script>
  const theme = localStorage.getItem('theme')
  document.documentElement.dataset.colorMode = theme === 'light' || theme === 'dark' ? theme : 'auto'
</script>
<style>
  :root { color-scheme: light dark; --bg: #fff; --fg: #1f2328; --muted: #59636e; --line: #d1d9e0; --raised: #f6f8fa; }
  @media (prefers-color-scheme: dark) { :root:not([data-color-mode=light]) { --bg: #0d1117; --fg: #f0f6fc; --muted: #9198a1; --line: #3d444d; --raised: #151b23; } }
  :root[data-color-mode=dark] { --bg: #0d1117; --fg: #f0f6fc; --muted: #9198a1; --line: #3d444d; --raised: #151b23; }
  body { margin: 0; font: 14px/1.5 -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: var(--fg); background: var(--bg); }
  .top { min-height: 56px; background: var(--raised); border-bottom: 1px solid var(--line); display: flex; flex-wrap: wrap; align-items: center; padding: 8px 24px; gap: 8px 12px; color: var(--muted); }
  .top b { color: var(--fg); }
  .top button { margin-left: auto; font: inherit; color: inherit; background: none; border: 1px solid var(--line); border-radius: 6px; padding: 4px 10px; cursor: pointer; }
  main { max-width: 1100px; margin: 20px auto 96px; padding: 0 24px; }
  h1 { font-size: 24px; font-weight: 400; margin: 0 0 8px; }
  .state { display: inline-block; background: #1f883d; color: #fff; border-radius: 999px; padding: 2px 10px; font-size: 13px; margin-right: 8px; }
  .hint { margin: 16px 0; padding: 10px 14px; border: 1px solid var(--line); border-radius: 6px; background: var(--raised); }
  .tabs { display: flex; gap: 20px; border-bottom: 1px solid var(--line); margin: 16px 0 12px; padding-bottom: 8px; color: var(--muted); }
  .tabs .on { color: var(--fg); font-weight: 600; }
  .file { border: 1px solid var(--line); border-radius: 6px; margin-bottom: 8px; padding: 8px 14px; background: var(--raised); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; overflow-wrap: anywhere; }
</style>
${shim}
</head>
<body>
<div class="top"><b>${DEMO_PR.owner} / ${DEMO_PR.repo}</b> · PR Sift demo <button type="button" onclick="location.assign('${DEMO_URL}')">Start over</button></div>
<main>
  <h1 class="js-issue-title">${esc(TITLE)}</h1>
  <div><span class="state">Open</span> haythamasalama wants to merge 4 commits into <code>main</code></div>
  <p class="hint">This page stands in for GitHub, and nothing you do here leaves your browser. Close PR Sift to see it, then open it again with the PR Sift button at the bottom right.</p>
  <div class="tabs"><span>Conversation</span><span>Commits 4</span><span class="on">Files changed ${FILES.length}</span></div>
  ${FILES.map((f) => `<div class="file">${esc(f)}</div>`).join('\n  ')}
  <script type="application/json" data-target="react-app.embeddedData">${JSON.stringify(PAGE_DATA)}</script>
  <rails-partial data-partial-name="pullRequestsConversationsRoute.Body" hidden><div class="comment-body markdown-body js-comment-body">${DESCRIPTION}</div></rails-partial>
</main>
<script src="${ext}content.js"></script>
</body>
</html>
`

// Pages go where Vite builds HTML, so the dev server and GitHub Pages both serve /pull/482/ and /pull/482/files/.
// The extension bundle and the diff are copied as they are.
export function buildDemo({ dist, pages, assets, version }) {
  if (!existsSync(`${dist}/content.js`)) {
    console.warn('Skipping the live demo: build the extension first (pnpm --filter @pr-sift/extension build).')
    return false
  }
  const ext = '/demo/ext/'
  // The Vue files of the example hold script tags, which would end this one.
  const example = JSON.stringify({ seed: SEED, api: API, version, installUrl: INSTALL_URL, ext }).replaceAll('<', '\\u003c')
  const shim = `<script>(${chromeShim})(${example})</script>`
  const root = `${pages}${PR_BASE}`
  mkdirSync(`${root}/files`, { recursive: true })
  mkdirSync(`${assets}/demo/ext`, { recursive: true })
  for (const file of ['content', 'highlighter', 'icons']) cpSync(`${dist}/${file}.js`, `${assets}/demo/ext/${file}.js`)
  writeFileSync(`${root}/index.html`, pullPage({ shim, ext }))
  writeFileSync(`${root}.html`, pullPage({ shim, ext }))
  writeFileSync(`${root}/files/index.html`, pullPage({ shim, ext }))
  return true
}
