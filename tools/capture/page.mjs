// The review of a demo pull request, opened in Playwright with GitHub and Chrome played by this file. films.mjs films it.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { BIG_DIFF, IMPORTANT } from './big-pr.mjs'

const root = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url))
const DIST = 'apps/extension/dist'
const files = (diff) => diff.split(/(?=^diff --git )/m)

// Fewer file types, so the review's bars have room.
export const WHOLE = files(BIG_DIFF)
  .filter((file) => /\.(php|md|vue|test\.ts)$/.test(file.split('\n')[0]))
  .join('')
export const MATTERS = files(WHOLE)
  .filter((file) => IMPORTANT.some((path) => file.split('\n')[0].endsWith(` b/${path}`)))
  .join('')
const TITLE = 'feat(billing): usage-based invoices'
export const PR = { owner: 'acme', repo: 'storefront', number: 482 }
const PR_URL = `https://github.com/${PR.owner}/${PR.repo}/pull/${PR.number}/files`
export const NOTES = [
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
  {
    id: 'n3',
    file: 'src/Domain/Billing/Usage/UsageRepository.php',
    side: 'new',
    line: 18,
    lineText: "->selectRaw('metric, sum(quantity) as quantity')",
    quote: '',
    text: 'This runs for every account at month end. Is (account_id, occurred_at) indexed?',
    createdAt: 3,
  },
]

const PAGE_DATA = {
  payload: {
    pullRequestsLayoutRoute: {
      pullRequest: {
        title: TITLE,
        author: { login: 'maya-chen', avatarUrl: 'https://avatars.githubusercontent.com/u/1?v=4' },
        baseBranch: 'main',
        headBranch: 'usage-lines',
        commitsCount: 4,
        state: 'OPEN',
      },
    },
  },
}

let commitCount = 0
const commit = (message, name, email, login) => {
  const n = ++commitCount
  const shas = ['0f1e2d3', '6b19e30', '1081140', 'cb869f7', '4e2a9d1', '9f8e7d6']
  const sha = (shas[n] ?? `${n}a2b3c4`).padEnd(40, '0')
  return {
    sha,
    parents: [{ sha: (shas[n - 1] ?? '0f1e2d3').padEnd(40, '0') }],
    commit: { message, author: { name, email, date: new Date(Date.now() - (6 - n) * 3600_000).toISOString() } },
    author: { login, avatar_url: login === 'maya-chen' ? 'https://avatars.githubusercontent.com/u/1?v=4' : undefined },
  }
}

const ago = (hours) => new Date(Date.now() - hours * 3600_000).toISOString()
const AUTHOR = { login: 'maya-chen', avatar_url: 'https://avatars.githubusercontent.com/u/1?v=4' }
const person = (login) => ({ login })
const threadUrl = (anchor) => `https://github.com/${PR.owner}/${PR.repo}/pull/${PR.number}#${anchor}`
const reviewComment = (id, path, line, user, body, hours, extra = {}) => ({
  id,
  path,
  line,
  side: 'RIGHT',
  body_html: body,
  created_at: ago(hours),
  html_url: threadUrl(`discussion_r${id}`),
  user,
  ...extra,
})

// What GitHub would answer. The films change it to play a new push.
export const API = {
  viewer: { login: 'taylor' },
  pull: {
    title: TITLE,
    body: '',
    comments: 0,
    review_comments: 0,
    commits: 4,
    mergeable_state: 'clean',
    user: AUTHOR,
    base: { ref: 'main', sha: 'b'.repeat(40) },
    head: { sha: 'a1b2c3d', label: 'maya-chen:usage-lines' },
  },
  issueComments: [],
  reviews: [],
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
      AUTHOR,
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
    reviewComment(
      905,
      'src/Domain/Billing/Usage/UsageRepository.php',
      13,
      person('taylor'),
      '<p>Name it <code>totalsForPeriod</code>?</p>',
      4,
    ),
  ],
  commits: [
    commit(
      'feat(billing): add usage lines to invoices\n\nCo-Authored-By: Claude <noreply@anthropic.com>',
      'Maya Chen',
      'maya@storefront.dev',
      'maya-chen',
    ),
    commit('feat(billing): list invoices in the business portal', 'Taylor', 'taylor@storefront.dev', 'taylor'),
    commit(
      'fix(billing): round totals to the currency precision\n\nCo-authored-by: Codex <codex@openai.com>',
      'Maya Chen',
      'maya@storefront.dev',
      'maya-chen',
    ),
    commit('test(billing): cover month-end usage totals', 'Maya Chen', 'maya@storefront.dev', 'maya-chen'),
  ],
}

const githubPage = (
  title,
) => `<!doctype html><html><head><meta charset="utf-8"><title>${title} by maya-chen · Pull Request #${PR.number} · ${PR.owner}/${PR.repo}</title>
<style>
  body { margin: 0; font: 14px/1.5 -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #1f2328; background: #fff; }
  .top { height: 64px; background: #f6f8fa; border-bottom: 1px solid #d1d9e0; display: flex; align-items: center; padding: 0 32px; gap: 12px; color: #59636e; }
  .top b { color: #1f2328; }
  main { max-width: 1200px; margin: 24px auto; padding: 0 32px; }
  h1 { font-size: 26px; font-weight: 400; margin: 0 0 8px; }
  .state { display: inline-block; background: #1f883d; color: #fff; border-radius: 999px; padding: 4px 12px; font-size: 13px; margin-right: 8px; }
  .tabs { display: flex; gap: 24px; border-bottom: 1px solid #d1d9e0; margin: 24px 0; padding-bottom: 8px; color: #59636e; }
  .tabs .on { color: #1f2328; font-weight: 600; border-bottom: 2px solid #fd8c73; padding-bottom: 8px; margin-bottom: -9px; }
  .file { border: 1px solid #d1d9e0; border-radius: 6px; margin-bottom: 16px; }
  .file header { background: #f6f8fa; padding: 8px 16px; border-bottom: 1px solid #d1d9e0; font-family: ui-monospace, monospace; font-size: 12px; }
  .file div { height: 120px; background: repeating-linear-gradient(#fff 0 20px, #f6f8fa 20px 21px); }
</style></head><body>
<div class="top"><b>${PR.owner} / ${PR.repo}</b> · Pull requests</div>
<main>
  <h1 class="js-issue-title">${title}</h1>
  <div><span class="state">Open</span> maya-chen wants to merge 4 commits into <code>main</code></div>
  <div class="tabs"><span>Conversation</span><span>Commits 4</span><span>Checks</span><span class="on">Files changed 41</span></div>
  <script type="application/json" data-target="react-app.embeddedData">${JSON.stringify(PAGE_DATA)}</script>
  
  ${Array.from({ length: 6 }, (_, i) => `<section class="file"><header>src/Domain/Billing/File${i + 1}.php</header><div></div></section>`).join('')}
</main></body></html>`

function chromeMock({ store, api, version }) {
  // Tips and the dots on new settings would sit in every shot.
  store.autoOpenTipDismissed ??= true
  store.mcpTipShown ??= true
  store.seenNew ??= ['auto-open', 'co-authors', 'saved-filters', 'updates']
  window.__api = api
  const listeners = new Set()
  const local = {
    get: async (key) => (typeof key === 'string' ? (key in store ? { [key]: store[key] } : {}) : { ...store }),
    set: async (values) => {
      const changes = {}
      for (const [k, v] of Object.entries(values)) {
        changes[k] = { oldValue: store[k], newValue: v }
        store[k] = v
      }
      for (const l of listeners) l(changes, 'local')
    },
    remove: async (key) => {
      delete store[key]
    },
  }
  window.chrome = {
    runtime: {
      id: 'pr-sift-demo',
      // The page side of the assistant's connection, so a film can ask what an assistant would.
      connect: () => {
        const pt = { listeners: [], wait: {} }
        ;(window.__ports ??= []).push(pt)
        return {
          onMessage: { addListener: (l) => pt.listeners.push(l) },
          onDisconnect: { addListener() {} },
          disconnect() {},
          postMessage: (m) => {
            if (m.type === 'answer') pt.wait[m.id]?.(m)
          },
        }
      },
      getManifest: () => ({ version, action: { default_title: 'PR Sift' } }),
      getURL: (p) => 'chrome-extension://x/' + p,
      sendMessage: (m, cb) => {
        if (!cb) return
        if (!api || m.type !== 'gh') return cb({ ok: false, status: 0 })
        const path = m.path.split('?')[0]
        const ok = (data) => cb({ ok: true, status: 200, data })
        if (m.method === 'PUT' && path.endsWith('/merge')) return ok({ sha: '9f8e7d6c5b4a', merged: true })
        if (m.method === 'POST' && path.endsWith('/reviews')) {
          const state = { APPROVE: 'APPROVED', REQUEST_CHANGES: 'CHANGES_REQUESTED', COMMENT: 'COMMENTED' }[m.body.event]
          api.reviews = [
            ...api.reviews,
            { id: 990, state, body_html: '', submitted_at: new Date().toISOString(), html_url: '#', user: api.viewer },
          ]
          return ok(api.reviews.at(-1))
        }
        if (path === '/graphql' && m.body?.query?.includes('closingIssuesReferences'))
          return ok({
            data: {
              repository: {
                pullRequest: {
                  closingIssuesReferences: {
                    nodes: [],
                  },
                },
              },
            },
          })
        if (path === '/user') return ok(api.viewer)
        if (path.endsWith('/reviews')) return ok(api.reviews)
        if (path.includes('/issues/')) return ok(api.issueComments)
        if (path.endsWith('/comments')) return ok(api.comments)
        if (path.endsWith('/commits')) return ok(api.commits)
        if (path.includes('/compare/')) return ok({ merge_base_commit: { sha: 'b'.repeat(40) } })
        if (path.includes('/pulls/')) return ok(api.pull)
        ok({})
      },
    },
    storage: { local, onChanged: { addListener: (l) => listeners.add(l), removeListener: (l) => listeners.delete(l) } },
  }
  navigator.clipboard.writeText = async () => undefined
  window.open = () => null
}

const avatar =
  '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#6d5bd0"/><text x="40" y="54" font-family="sans-serif" font-size="38" font-weight="600" fill="#fff" text-anchor="middle">M</text></svg>'

/** `live.diff` and `live.sha` can change while the page is open. `raw` answers for the bytes of a picture. */
export async function open(
  browser,
  { theme, style = 'prsift', title = TITLE, diff = WHOLE, notes = [], settings = {}, scale = 2, viewport, raw = null },
) {
  const { version } = JSON.parse(readFileSync(root('apps/extension/manifest.json'), 'utf8'))
  const context = await browser.newContext({ viewport, deviceScaleFactor: scale, colorScheme: theme })
  const store = {
    token: 'demo',
    settings: { theme, themeStyle: style, codeTheme: 'github', assistant: 'claude-code', sidebarWidth: 250, ...settings },
    [`notes:${PR.owner}/${PR.repo}#${PR.number}`]: notes,
  }
  const api = structuredClone(API)
  api.pull.title = title
  await context.addInitScript(chromeMock, { store, api, version })
  const live = { diff, sha: API.commits.at(-1).sha }
  await context.route('**/*', (route) => {
    const url = route.request().url()
    if (url.startsWith('data:') || url.startsWith('chrome')) return route.continue()
    if (url.includes('avatars')) return route.fulfill({ contentType: 'image/svg+xml', body: avatar })
    if (url.endsWith('.diff')) return route.fulfill({ contentType: 'text/plain', body: live.diff })
    if (url.includes('/raw/')) return route.fulfill(raw ? { contentType: 'image/png', body: raw(url) } : { status: 404 })
    if (url.includes('github.com'))
      return route.fulfill({
        contentType: 'text/html',
        body: `${githubPage(title)}<script type="text/plain">{"headSha":"${live.sha}"}</script>`,
      })
    return route.abort()
  })
  const page = await context.newPage()
  page.on('pageerror', (error) => console.error(String(error)))
  await page.goto(PR_URL)
  await page.addScriptTag({ path: root(`${DIST}/highlighter.js`) })
  await page.addScriptTag({ path: root(`${DIST}/content.js`) })
  await page.waitForTimeout(300)
  await page.getByRole('button', { name: /PR Sift/ }).click()
  await page.locator('section[data-file]').first().waitFor({ timeout: 15_000 })
  await page.waitForTimeout(1200)
  return { context, page, live }
}
