// Takes the review's own markup for the last step of the welcome, where the themes are pressed and seen at once:
// apps/extension/src/features/welcome/lookSample.html. The live styles color it, so it holds no color of its own. Run it
// again when the review's look changes. Build the extension first.
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { BIG_DIFF, IMPORTANT } from './big-pr.mjs'

const root = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url))
const TITLE = 'feat(billing): usage-based invoices'
/** LookStage.vue scales it from this width. */
const SIZE = { width: 1000, height: 640 }
/** Only what shows: the first two files, and no code past the edge. */
const FILES = 2
const LAST_FILE_LINES = 12

// Short lines come first, so that no line of code is cut.
const FIRST = `diff --git a/src/useInvoices.ts b/src/useInvoices.ts
index 1a2b3c4..5d6e7f8 100644
--- a/src/useInvoices.ts
+++ b/src/useInvoices.ts
@@ -1,13 +1,20 @@
 import { ref, computed } from 'vue'
 
 export function useInvoices(id: string) {
-  const items = ref([])
+  const items = ref<Invoice[]>([])
+  const state = ref('idle')
 
   // Paid invoices stay at the end
+  const open = computed(() =>
+    items.value.filter((i) => !i.paid),
+  )
 
   async function load() {
-    items.value = await get(id)
+    const res = await fetch(\`/api/\${id}\`)
+    if (!res.ok) throw new Error('Failed')
+    items.value = await res.json()
+    state.value = 'ready'
   }
 
   return { items, open, state, load }
 }
`
const rest = BIG_DIFF.split(/(?=^diff --git )/m).filter((file) => IMPORTANT.some((path) => file.includes(` b/${path}\n`)))
const diff = FIRST + rest.slice(0, 5).join('')

function chromeMock({ title }) {
  const store = {
    token: 'demo',
    settings: { theme: 'light', themeStyle: 'prsift', codeTheme: 'github', assistant: 'claude-code' },
    start: { opens: 9 },
    newsFrom: '99.0.0',
    mcpTipShown: true,
    autoOpenTipDismissed: true,
    seenNew: ['auto-open', 'co-authors', 'saved-filters', 'updates'],
  }
  const user = { login: 'maya-chen', avatar_url: '' }
  const pull = { title, body: '', comments: 0, review_comments: 0, commits: 4, mergeable_state: 'clean', user, head: { sha: 'a1b2c3d' } }
  const answer = (path) =>
    path === '/user' ? { login: 'taylor' } : /\/pulls\/\d+$/.test(path) ? pull : /\/(reviews|comments|commits)$/.test(path) ? [] : {}
  window.chrome = {
    runtime: {
      id: 'pr-sift-demo',
      getManifest: () => ({ version: '99.0.0', action: { default_title: 'PR Sift' } }),
      getURL: (path) => `chrome-extension://demo/${path}`,
      sendMessage: (m, cb) =>
        cb?.(m.type === 'gh' ? { ok: true, status: 200, data: answer(m.path.split('?')[0]) } : { ok: false, status: 0 }),
    },
    storage: {
      local: {
        get: async (key) => (typeof key === 'string' ? { [key]: store[key] } : { ...store }),
        set: async (values) => void Object.assign(store, values),
        remove: async (key) => void delete store[key],
      },
      onChanged: { addListener() {}, removeListener() {} },
    },
  }
}

function markup({ files, lines }) {
  const host = document.getElementById('pr-sift-host')
  const roots = [...host.shadowRoot.querySelectorAll('.ps-root')]
  const root = roots.sort((a, b) => b.outerHTML.length - a.outerHTML.length)[0].cloneNode(true)
  for (const file of [...root.querySelectorAll('section[data-file]')].slice(files)) file.remove()
  const last = [...root.querySelectorAll('section[data-file]')].at(-1)
  for (const line of [...last.querySelectorAll('tr')].slice(lines)) line.remove()

  const comments = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_COMMENT)
  while (walker.nextNode()) comments.push(walker.currentNode)
  for (const comment of comments) comment.remove()

  // Only what the styles read stays: it is a picture, and nothing in it can be pressed.
  const keep =
    /^(class|style|data-(state|closed|slot|size|variant|orientation|side)|viewBox|d|cx|cy|r|rx|ry|x|y|x1|x2|y1|y2|width|height|fill|stroke.*|points|colspan|placeholder|transform|aria-(pressed|checked|current|expanded|selected))$/
  for (const el of root.querySelectorAll('*')) for (const { name } of [...el.attributes]) if (!keep.test(name)) el.removeAttribute(name)
  return root.innerHTML
}

const browser = await chromium.launch({ executablePath: process.env.PR_SIFT_CHROMIUM })
const context = await browser.newContext({ viewport: SIZE, colorScheme: 'light' })
await context.addInitScript(chromeMock, { title: TITLE })
await context.route(/^https:/, (route) =>
  route.request().url().endsWith('.diff')
    ? route.fulfill({ contentType: 'text/plain', body: diff })
    : route.fulfill({ contentType: 'text/html', body: `<!doctype html><title>${TITLE}</title><h1 class="js-issue-title">${TITLE}</h1>` }),
)
const page = await context.newPage()
await page.goto('https://github.com/acme/storefront/pull/482/files')
await page.addScriptTag({ path: root('apps/extension/dist/highlighter.js') })
await page.addScriptTag({ path: root('apps/extension/dist/content.js') })
await page.getByRole('button', { name: /PR Sift/ }).click()
await page.locator('section[data-file] td span').first().waitFor()
await page.waitForTimeout(1500)
const html = await page.evaluate(markup, { files: FILES, lines: LAST_FILE_LINES })
writeFileSync(root('apps/extension/src/features/welcome/lookSample.html'), html)
console.log(`lookSample.html, ${Math.round(html.length / 1024)} KB`)
await browser.close()
