// Launches the built app with a throwaway profile against a stubbed GitHub, and walks through every screen.
// Usage: node tests/e2e/smoke.mjs <projects folder> <screenshots folder>
// The projects folder needs a repository `shop` (origin github.com/acme/shop) with a worktree on `feature/cart`,
// a second clone of it, `shop-copy`, a repository `docs` (origin github.com/acme/docs) and repositories `r0` to `r7`.
import { _electron as electron } from 'playwright'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const [projects, shots = tmpdir()] = process.argv.slice(2)
const app = fileURLToPath(new URL('../../out/main/index.js', import.meta.url))
const config = mkdtempSync(join(tmpdir(), 'pr-sift-smoke-'))

const electronApp = await electron.launch({
  args: [app, '--no-sandbox', '--disable-gpu'],
  env: { ...process.env, XDG_CONFIG_HOME: config, APPDATA: config },
})
const errors = []
await electronApp.evaluate(() => {
  const json = (body, headers = {}) =>
    new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json', ...headers } })
  const pull = {
    number: 7,
    title: 'Add a shopping cart',
    url: 'https://github.com/acme/shop/pull/7',
    isDraft: false,
    updatedAt: new Date(Date.now() - 3_600_000).toISOString(),
    reviewDecision: 'REVIEW_REQUIRED',
    headRefName: 'feature/cart',
    baseRefName: 'main',
    additions: 2,
    deletions: 0,
    mergeable: 'MERGEABLE',
    mergeStateStatus: 'BLOCKED',
    viewerCanMergeAsAdmin: false,
    repository: { name: 'shop', viewerPermission: 'WRITE', owner: { login: 'acme' } },
    author: { login: 'teammate', avatarUrl: null },
    labels: { nodes: [{ name: 'feature', color: '0e8a16' }] },
    comments: { totalCount: 2 },
    reviewRequests: { nodes: [{ requestedReviewer: { login: 'octo-test' } }] },
    commits: { nodes: [{ commit: { statusCheckRollup: { state: 'SUCCESS' } } }] },
  }
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input))
    if (url.pathname === '/user')
      return json({ login: 'octo-test', name: 'Octo Test', avatar_url: null }, { 'x-oauth-scopes': 'repo, read:org' })
    if (url.pathname === '/graphql') {
      const query = JSON.parse(init.body).query
      if (query.includes('viewer { login }'))
        return json({
          data: {
            viewer: { login: 'octo-test' },
            search: {
              nodes: [
                {
                  ...pull,
                  headRefOid: 'abc123',
                  changedFiles: 1,
                  files: { nodes: [{ path: 'docs/cart.md' }] },
                  latestReviews: { nodes: [] },
                  commits: {
                    nodes: [{ commit: { pushedDate: null, committedDate: pull.updatedAt, statusCheckRollup: { state: 'SUCCESS' } } }],
                  },
                },
                {
                  ...pull,
                  number: 8,
                  title: 'Speed up checkout',
                  url: 'https://github.com/acme/shop/pull/8',
                  headRefOid: 'def456',
                  changedFiles: 3,
                  files: { nodes: [{ path: 'src/checkout.js' }, { path: 'src/cart.js' }, { path: 'README.md' }] },
                  latestReviews: { nodes: [] },
                  commits: {
                    nodes: [{ commit: { pushedDate: null, committedDate: pull.updatedAt, statusCheckRollup: { state: 'FAILURE' } } }],
                  },
                },
              ],
            },
          },
        })
      if (query.includes('type: USER'))
        return json({ data: { search: { nodes: [{ login: 'omarbenz', name: 'Omar Benz', avatarUrl: null }] } } })
      if (query.includes('mentionableUsers'))
        return json({
          data: {
            repository: {
              defaultBranchRef: { name: 'main' },
              labels: {
                nodes: [
                  { name: 'docs', color: '0075ca' },
                  { name: 'feature', color: '0e8a16' },
                  { name: 'bug', color: 'd73a4a' },
                ],
              },
              mentionableUsers: {
                nodes: [
                  { login: 'teammate', name: 'Omar Haddad', avatarUrl: null },
                  { login: 'octo-test', name: 'Octo Test', avatarUrl: null },
                ],
              },
              object: {
                entries: [
                  { name: 'src', type: 'tree' },
                  { name: 'docs', type: 'tree' },
                  { name: 'README.md', type: 'blob' },
                ],
              },
            },
          },
        })
      if (query.includes('review:')) globalThis.inboxAsked = (globalThis.inboxAsked ?? 0) + 1
      if (query.includes('review:')) return json({ data: { review: { nodes: [pull] }, mine: { nodes: [] }, assigned: { nodes: [] } } })
      return json({ data: { repository: { defaultBranchRef: { name: 'main' }, pullRequests: { nodes: [pull] }, issues: { nodes: [] } } } })
    }
    if (url.pathname === '/repos/acme/shop/pulls/7')
      return json({
        title: 'Add a shopping cart',
        changed_files: 1,
        head: { sha: 'abc123', ref: 'feature/cart' },
        base: { ref: 'main' },
        user: { login: 'teammate' },
        state: 'open',
        body_html: '<p>Adds a cart.</p>',
      })
    if (url.pathname === '/repos/acme/shop/pulls/7/files')
      return json([
        {
          filename: 'src/cart.js',
          status: 'added',
          additions: 2,
          deletions: 0,
          patch: '@@ -0,0 +1,2 @@\n+export const cart = []\n+export const add = (x) => cart.push(x)',
          sha: '1',
          blob_url: 'https://github.com/acme/shop/blob/abc123/src/cart.js',
        },
      ])
    return json([])
  }
})
const page = await electronApp.firstWindow()
await page.emulateMedia({ colorScheme: process.env.SMOKE_THEME === 'light' ? 'light' : 'dark' })
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push(String(e)))
await page.setViewportSize({ width: 1180, height: 780 })
process.on('uncaughtException', async (e) => {
  await page.screenshot({ path: join(shots, 'failure.png') }).catch(() => undefined)
  console.error(String(e), '\nConsole errors:\n' + errors.join('\n'))
  await electronApp.close().catch(() => undefined)
  process.exit(1)
})

await page.getByText('Sign in with GitHub').waitFor()
await electronApp.evaluate(async ({ BrowserWindow }) => {
  for (let i = 0; i < 50 && !BrowserWindow.getAllWindows()[0]?.isVisible(); i++) await new Promise((r) => setTimeout(r, 100))
})
await page.screenshot({ path: join(shots, '1-sign-in.png') })
await page.getByLabel('Personal access token').fill('ghp_example_token_for_smoke_test')
await page.getByRole('button', { name: 'Sign in', exact: true }).click()
// First run: pick a style (it applies at once), then the short tour of projects.
await page.getByRole('heading', { name: 'Pick your style' }).waitFor()
await page.waitForTimeout(300)
await page.screenshot({ path: join(shots, '1b-onboarding-style.png') })
await page.getByRole('button', { name: 'Continue' }).click()
await page.getByRole('heading', { name: 'Add your projects' }).waitFor()
await page.screenshot({ path: join(shots, '1c-onboarding-projects.png') })
await page.getByRole('button', { name: 'Back' }).click()
await page.getByRole('heading', { name: 'Pick your style' }).waitFor()
await page.getByRole('button', { name: 'Continue' }).click()
await page.getByRole('button', { name: 'Skip for now' }).click()
await page.getByRole('heading', { name: 'Needs you' }).waitFor()
await page.getByText('Add a shopping cart').waitFor()
await page.screenshot({ path: join(shots, '2-inbox.png') })
// ⋯ on a row holds Close pull request, which asks first and can delete the branch too.
await page.getByRole('button', { name: 'More for #7' }).first().click()
await page.getByRole('menuitem', { name: 'Close pull request' }).waitFor()
await page.screenshot({ path: join(shots, '2c-row-more.png') })
await page.getByRole('menuitem', { name: 'Close pull request' }).click()
await page.getByRole('dialog').getByText('Also delete the branch').waitFor()
await page.screenshot({ path: join(shots, '2d-close-confirm.png') })
await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
await page.getByRole('dialog').waitFor({ state: 'detached' })
// Projects only keeps the pull requests of the projects you added, and is remembered.
await page.getByRole('switch', { name: 'Projects only' }).click()
await page.waitForTimeout(200)
await page.screenshot({ path: join(shots, '2p-inbox-projects-only.png') })
if ((await page.evaluate(() => localStorage.getItem('ps:inbox-projects-only'))) !== '1') throw new Error('Projects only was not kept')
await page.getByRole('switch', { name: 'Projects only' }).click()
await page.getByText('Add a shopping cart').waitFor()
// Group by repository: a heading per repository that folds away, rows keep only their number.
await page.getByRole('button', { name: /^View/ }).click()
await page.locator('[data-slot=popover-content]').getByText('Repository', { exact: true }).click()
await page.keyboard.press('Escape')
await page.getByRole('button', { name: /acme\/shop/ }).waitFor()
await page.getByRole('button', { name: /^View · by repository/ }).waitFor()
await page.waitForTimeout(200)
await page.screenshot({ path: join(shots, '2g-inbox-grouped.png') })
// Collapse all folds every group at once; Expand all opens them again.
if (await page.getByRole('button', { name: 'Collapse all' }).count()) {
  await page.getByRole('button', { name: 'Collapse all' }).click()
  if (await page.getByText('Add a shopping cart').count()) throw new Error('Collapse all left rows showing')
  await page.screenshot({ path: join(shots, '2h-inbox-collapsed.png') })
  await page.getByRole('button', { name: 'Expand all' }).click()
  await page.getByText('Add a shopping cart').waitFor()
}
await page.getByRole('button', { name: /acme\/shop/ }).click()
if (await page.getByText('Add a shopping cart').count()) throw new Error('Folding the group left its rows showing')
await page.getByRole('button', { name: /acme\/shop/ }).click()
await page.getByRole('button', { name: /^View/ }).click()
await page.locator('[data-slot=popover-content]').getByText('None', { exact: true }).click()
await page.keyboard.press('Escape')
// In a list, a button shows only when you can use it: you can approve this one, but GitHub would refuse a merge.
await page.getByRole('button', { name: 'Approve', exact: true }).first().waitFor()
if (await page.getByRole('button', { name: 'Choose how to merge' }).count()) throw new Error('Merge shows on a blocked pull request')
// A change made from the app (here a review) makes the lists look again on their own, with no Refresh.
const inboxAsked = () => electronApp.evaluate(() => globalThis.inboxAsked ?? 0)
const before = await inboxAsked()
await page.evaluate(() =>
  window.prSift.invoke('gh:request', { type: 'gh', path: '/repos/acme/shop/pulls/7/reviews', method: 'POST', body: { event: 'COMMENT' } }),
)
for (let i = 0; (await inboxAsked()) === before; i++) {
  if (i > 40) throw new Error('Needs you did not look again after a change')
  await page.waitForTimeout(100)
}
await page.setViewportSize({ width: 1600, height: 800 })
await page.waitForTimeout(300)
await page.screenshot({ path: join(shots, '2w-inbox-wide.png') })
await page.setViewportSize({ width: 1180, height: 780 })

await page.getByText('Add a shopping cart').click()
await page.getByText('src/cart.js').first().waitFor({ timeout: 15_000 })
await page.waitForTimeout(600)
await page.screenshot({ path: join(shots, '3-review.png') })
// Share copies the links a teammate needs, since the app has no address bar.
await page.getByRole('button', { name: 'Share' }).click()
await page.getByRole('menuitem', { name: /Copy GitHub link/ }).waitFor()
if (await page.getByRole('menuitem', { name: /PR Sift link/ }).count()) throw new Error('Share still offers a PR Sift link')
await page.waitForTimeout(250)
await page.screenshot({ path: join(shots, '3s-review-share.png') })
await page.getByRole('menuitem', { name: /Copy GitHub link/ }).click()
await page.getByRole('menu').waitFor({ state: 'detached' })
await page.keyboard.press('Escape')
await page.getByText('src/cart.js').first().waitFor({ state: 'detached' })

// A prsift:// link from the browser opens its pull request, wherever the app is.
await electronApp.evaluate(({ BrowserWindow }) =>
  BrowserWindow.getAllWindows()[0].webContents.send('pull:open', { owner: 'acme', repo: 'shop', number: 7 }),
)
await page.getByText('src/cart.js').first().waitFor({ timeout: 15_000 })
await page.keyboard.press('Escape')
await page.getByRole('heading', { name: 'Needs you' }).waitFor()
// So does pasting a GitHub link outside a text field.
await page.evaluate(() => {
  const data = new DataTransfer()
  data.setData('text/plain', 'https://github.com/acme/shop/pull/7/files')
  document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true }))
})
await page.getByText('src/cart.js').first().waitFor({ timeout: 15_000 })
await page.keyboard.press('Escape')
await page.getByRole('heading', { name: 'Needs you' }).waitFor()

await page.evaluate(async (root) => {
  await window.prSift.invoke('settings:set', { roots: [root] })
}, projects)
await page.getByRole('button', { name: 'Add projects' }).click()
await page.getByRole('dialog').getByText('shop', { exact: true }).click()
await page.screenshot({ path: join(shots, '4-add-project.png') })
await page
  .getByRole('dialog')
  .getByRole('button', { name: /^Add 1 project/ })
  .click()
await page.getByRole('heading', { name: 'shop' }).waitFor()
await page
  .getByText(/Waiting for you/i)
  .first()
  .waitFor()
await page.screenshot({ path: join(shots, '5-project-pulls.png') })
// The repository's description sits short at the start of the facts line; a click shows all of it.
const about = page.locator('[aria-label="About this project"] button[aria-expanded]')
if (await about.count()) {
  await about.click()
  await page.waitForTimeout(150)
  await page.screenshot({ path: join(shots, '5d-description-open.png') })
  await about.click()
}
// The Branches and Worktrees tabs know their counts before you visit them.
await page.waitForFunction(() =>
  ['Branches', 'Worktrees'].every((name) =>
    /\d/.test([...document.querySelectorAll('[role=tab]')].find((t) => t.textContent.includes(name))?.textContent ?? ''),
  ),
)
// Filters narrow the list; the View menu hides row details everywhere.
await page.getByRole('button', { name: /^Filter/ }).click()
await page.getByRole('menuitem', { name: 'Author' }).click()
// The submenu opens to the left here; reach it from the keyboard so the pointer doesn't cross the other items.
await page.keyboard.press('ArrowRight')
await page.getByRole('menuitemcheckbox', { name: /teammate/ }).press('Enter')
await page.waitForTimeout(250)
await page.screenshot({ path: join(shots, '5f-filter-author.png') })
await page.keyboard.press('Escape')
await page.keyboard.press('Escape')
await page.getByRole('button', { name: 'Remove the author filter teammate' }).waitFor()
await page.getByRole('button', { name: /^View/ }).click()
await page.getByRole('switch', { name: 'Labels' }).click()
await page.getByRole('switch', { name: 'Branch' }).click()
await page.waitForTimeout(250)
await page.screenshot({ path: join(shots, '5v-view-menu.png') })
// Group by status: needs review, changes asked, approved and the rest, each a folding group.
await page.getByLabel('Group by').getByText('Status', { exact: true }).click()
await page.keyboard.press('Escape')
await page
  .getByRole('button', { name: /^Needs review\s*\d/ })
  .first()
  .waitFor()
await page.waitForTimeout(250)
await page.screenshot({ path: join(shots, '5s-group-status.png') })
await page.getByRole('button', { name: /^View/ }).click()
await page.keyboard.press('Escape')
if (await page.getByText('feature', { exact: true }).count()) throw new Error('Labels still show after hiding them')
await page.screenshot({ path: join(shots, '5w-view-branch.png') })
await page.getByRole('button', { name: /^View/ }).click()
await page.getByRole('button', { name: 'Reset' }).click()
await page.keyboard.press('Escape')
await page.getByRole('button', { name: 'Remove the author filter teammate' }).click()

const tab = (name) => page.getByRole('tab', { name: new RegExp(`^${name}`) })
await tab('Worktrees').click()
await page.getByRole('button', { name: 'feature/cart', exact: true }).waitFor()
await page.waitForTimeout(800)
await page.screenshot({ path: join(shots, '6-project-worktrees.png') })

// A worktree's changes, read like a pull request.
await page.getByRole('button', { name: 'feature/cart', exact: true }).click()
await page.getByText('remember the milk').waitFor()
// It opens on everything the branch changed, committed or not, so the page is never empty.
await page.getByText('src/cart.js').first().waitFor()
await page.waitForTimeout(500)
await page.screenshot({ path: join(shots, '7-worktree-changes.png') })
// Focus hides the app's sidebar so the changes get the whole window, as in a review.
await page.getByRole('button', { name: 'Focus', exact: true }).click()
await page.getByRole('navigation', { name: 'Sections' }).waitFor({ state: 'hidden' })
await page.waitForTimeout(300)
await page.screenshot({ path: join(shots, '7f-worktree-focus.png') })
await page.getByRole('button', { name: 'Show the sidebar' }).click()
await page.getByRole('navigation', { name: 'Sections' }).waitFor()
// The gear opens the same settings sheet as a pull request's review.
await page.locator('button[title="Settings"]').click()
await page.getByRole('dialog').getByText('Appearance').first().waitFor()
await page.waitForTimeout(400)
await page.screenshot({ path: join(shots, '7s-worktree-settings.png') })
await page.keyboard.press('Escape')
await page.getByRole('dialog').waitFor({ state: 'detached' })
// The More menu opens, rather than a tooltip catching the click.
await page.getByRole('button', { name: 'More', exact: true }).click()
await page.getByRole('menuitem', { name: 'Copy the branch name' }).waitFor()
await page.screenshot({ path: join(shots, '7m-worktree-more.png') })
await page.keyboard.press('Escape')
await page.getByRole('group', { name: 'Show' }).getByText('Whole branch').click()
await page.waitForTimeout(500)
await page.screenshot({ path: join(shots, '7b-worktree-branch.png') })
// The branch's commits, and one commit on its own.
await page.getByRole('button', { name: 'Commits' }).click()
await page.getByText('Let people add items to the cart').waitFor()
await page.waitForTimeout(500)
await page.screenshot({ path: join(shots, '7c-worktree-commits.png') })
await page.getByText('Add the cart', { exact: true }).click()
await page.getByRole('button', { name: 'Newer commit' }).waitFor()
await page.waitForTimeout(500)
await page.screenshot({ path: join(shots, '7d-worktree-commit.png') })
await page.getByRole('button', { name: 'Back to the whole branch' }).click()
await page.getByRole('group', { name: 'Show' }).getByText('Uncommitted').click()
// Wait for the uncommitted files to replace the branch's before acting on one.
await page.getByText('src/cart.js').first().waitFor({ state: 'detached' })
await page.getByRole('button', { name: 'Discard changes' }).first().click()
await page.getByRole('dialog').getByText('Throw away the changes in notes.txt?').waitFor()
await page.keyboard.press('Escape')
await page.getByRole('button', { name: 'Back' }).first().click()

await page.getByRole('button', { name: 'More for feature/cart' }).click()
await page.getByRole('menuitem', { name: 'Rename' }).click()
await page.getByRole('textbox', { name: 'Folder' }).fill('shop-cart-v2')
await page.getByRole('button', { name: 'Save' }).click()
await page.getByText('Renamed to feature/cart.').waitFor()
await page.getByText('shop-cart-v2').first().waitFor()

await page.getByRole('button', { name: 'New worktree' }).click()
await page.getByRole('textbox', { name: 'Branch' }).fill('feature/wishlist')
await page.getByRole('button', { name: 'Create worktree' }).click()
await page.getByRole('button', { name: 'feature/wishlist', exact: true }).waitFor()
await page.waitForTimeout(800)
await page.screenshot({ path: join(shots, '8-worktrees-after.png') })

await tab('Branches').click()
await page.getByText('old-merged').waitFor()
// The current branch sits in the header; picking another one checks it out, like GitHub Desktop.
await page.getByRole('button', { name: 'Current branch' }).click()
await page.getByRole('menuitem', { name: /^develop/ }).waitFor()
await page.waitForTimeout(300)
await page.screenshot({ path: join(shots, '9-branch-picker.png') })
await page.getByRole('menuitem', { name: /^develop/ }).click()
await page.getByText('Switched to develop').waitFor({ timeout: 10_000 })
if (!(await page.getByRole('button', { name: 'Current branch' }).innerText()).includes('develop'))
  throw new Error('header still shows the old branch')
await page.locator('[data-branch="develop"]').getByText('Current').waitFor()
await page.screenshot({ path: join(shots, '9a-switched-branch.png') })
// And back from the row's menu.
await page.getByRole('button', { name: 'More for main' }).click()
await page.getByRole('menuitem', { name: 'Switch to this branch' }).click()
await page.locator('[data-branch="main"]').getByText('Current').waitFor({ timeout: 10_000 })
// The picker above the list finds any branch by name to switch to.
await page.getByRole('button', { name: 'Switch branch' }).click()
await page.getByRole('textbox', { name: 'Find a branch' }).fill('zz')
await page.getByRole('menuitem', { name: /^zz-feature/ }).waitFor()
await page.waitForTimeout(250)
await page.screenshot({ path: join(shots, '9c-branches-picker.png') })
await page.keyboard.press('Escape')
// Clicking a branch opens it like a pull request: what it adds since it left main, and its commits.
await page.locator('[data-branch="feature/cart"]').click()
await page.getByText('src/cart.js').first().waitFor({ timeout: 15_000 })
await page.getByRole('button', { name: /Files changed/ }).waitFor()
if (await page.getByText('notes.txt').count()) throw new Error('the branch view shows uncommitted files')
await page.waitForTimeout(600)
await page.screenshot({ path: join(shots, '9d-branch-like-pr.png') })
// The code around a change opens up, read from git, as in a pull request.
await page
  .getByRole('button', { name: /^Show (\d+ hidden lines|more lines above)$/ })
  .first()
  .click()
await page.getByText('export const v5 = 5', { exact: true }).waitFor()
// Private notes work here too. They stay on this computer, so there is nothing to post them to.
{
  const row = page.locator('tr', { hasText: 'export const v20 = 2000' }).first()
  await row.hover()
  await row.getByRole('button', { name: 'Add a private note' }).focus()
  await page.keyboard.press('Enter')
  await page.getByPlaceholder(/Private note/).fill('Why 2000 here?')
  await page.getByRole('button', { name: 'Save note' }).click()
  await page.getByText('Why 2000 here?').first().waitFor()
  if (await page.getByRole('button', { name: 'Post to GitHub' }).count()) throw new Error('a local note offers to post to GitHub')
  await page.getByRole('button', { name: 'Notes, 1 open' }).click()
  await page.getByRole('dialog').getByText('Why 2000 here?').waitFor()
  await page.waitForTimeout(300)
  await page.screenshot({ path: join(shots, '9e-branch-notes.png') })
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
}
await page.getByRole('button', { name: 'Back' }).first().click()
await page.getByText('old-merged').waitFor()
// The main branch stays on top and can't be deleted; other branches, develop included, can.
{
  const names = await page.locator('[data-branch]').evaluateAll((rows) => rows.map((r) => r.getAttribute('data-branch')))
  if (names[0] !== 'main') throw new Error(`main branch not first: ${names.join()}`)
  if (!(await page.getByRole('checkbox', { name: 'Select main' }).isDisabled())) throw new Error('main can be selected for deleting')
  if (await page.getByRole('checkbox', { name: 'Select develop' }).isDisabled()) throw new Error('develop is locked')
  if ((await page.getByLabel('Main branch').count()) !== 1) throw new Error('more than one main branch')
}
await page.getByRole('checkbox', { name: 'Select old-merged' }).click()
await page.waitForTimeout(300)
await page.screenshot({ path: join(shots, '9-branches.png') })
await page.getByRole('button', { name: 'Clear the selection' }).click()
// The narrowest the window goes: the project pages must still fit.
await page.setViewportSize({ width: 760, height: 700 })
await page.waitForTimeout(300)
await page.screenshot({ path: join(shots, '9b-branches-narrow.png') })
await tab('Pull requests').click()
await page.waitForTimeout(300)
await page.screenshot({ path: join(shots, '5b-pulls-narrow.png') })
await tab('Worktrees').click()
await page.waitForTimeout(500)
await page.screenshot({ path: join(shots, '6b-worktrees-narrow.png') })
await page.setViewportSize({ width: 1180, height: 780 })

await page.getByRole('button', { name: 'Delete feature/wishlist', exact: true }).click()
await page.getByRole('dialog').getByText('can’t be brought back').waitFor()
await page.screenshot({ path: join(shots, '8a-delete-confirm.png') })
await page.getByRole('dialog').getByRole('button', { name: 'Delete permanently' }).click()
await page.getByText('Deleted feature/wishlist. The branch is kept.').waitFor()

await tab('Hidden files').click()
await page.getByText('Build output').first().waitFor({ timeout: 20_000 })
await page.waitForTimeout(800)
await page.screenshot({ path: join(shots, '10-hidden-files.png') })

await page.getByRole('button', { name: 'Auto-approve' }).click()
await page.getByRole('heading', { name: 'Auto-approve' }).waitFor()
await page.waitForTimeout(400)
await page.screenshot({ path: join(shots, '12a-auto-approve-empty.png') })
await page.getByRole('button', { name: /^Docs only/ }).click()
await page.getByText('Would approve now').waitFor()
await page.waitForTimeout(1000)
await page.screenshot({ path: join(shots, '12-auto-approve-rule.png') })
await page.setViewportSize({ width: 1600, height: 900 })
await page.getByRole('button', { name: 'More conditions' }).click()
await page.waitForTimeout(400)
await page.screenshot({ path: join(shots, '12w-auto-approve-wide.png') })
await page.evaluate(() => document.querySelector('main')?.scrollTo(0, 10_000))
await page.waitForTimeout(300)
await page.screenshot({ path: join(shots, '12w2-auto-approve-wide-scrolled.png') })
await page.evaluate(() => document.querySelector('main')?.scrollTo(0, 0))
await page.getByRole('button', { name: 'More conditions' }).click()
// A laptop-sized window still has room for the preview beside the rule.
await page.setViewportSize({ width: 1250, height: 800 })
await page.waitForTimeout(300)
await page.screenshot({ path: join(shots, '12m-auto-approve-medium.png') })
await page.setViewportSize({ width: 1180, height: 780 })
await page.getByRole('button', { name: 'Repositories' }).click()
await page.getByLabel('Search repositories').waitFor()
await page.waitForTimeout(400)
await page.screenshot({ path: join(shots, '13-auto-approve-repos.png') })
await page.keyboard.press('Escape')
await page.getByRole('combobox', { name: 'Only from' }).fill('o')
await page.waitForTimeout(500)
await page.screenshot({ path: join(shots, '14-people-typeahead.png') })
await page.getByRole('combobox', { name: 'Only from' }).fill('')
await page.setViewportSize({ width: 760, height: 700 })
await page.waitForTimeout(300)
await page.screenshot({ path: join(shots, '12b-auto-approve-narrow.png') })
await page.setViewportSize({ width: 1180, height: 780 })
await page.getByRole('button', { name: 'Save rule' }).click()
await page.getByRole('heading', { name: 'Auto-approve' }).waitFor()
await page.waitForTimeout(800)
await page.screenshot({ path: join(shots, '12c-auto-approve-list.png') })
// What it approved is a table under the rules, always in view.
const approvals = page.getByRole('region', { name: 'What it approved' })
await approvals.waitFor()
await page.waitForTimeout(400)
await page.screenshot({ path: join(shots, '12d-auto-approve-history.png') })
// In a dry run the table lists what it would approve, and each pull request opens in the review here, not in a browser.
await page.locator('[aria-label="Mode"]').getByText('Dry run', { exact: true }).click()
await approvals.getByRole('button', { name: 'Look now' }).click()
const logRow = approvals.getByRole('row', { name: /Would approve/ })
await logRow.first().waitFor({ timeout: 15_000 })
const logCells = await logRow.first().locator('td').allInnerTexts()
if (!logCells.some((t) => t.trim())) throw new Error('the approvals table row is empty')
await page.waitForTimeout(300)
await page.screenshot({ path: join(shots, '12e-auto-approve-history-dry.png') })
await logRow.first().focus()
await page.keyboard.press('Enter')
await page.getByRole('button', { name: 'Share' }).waitFor({ timeout: 15_000 })
await page.waitForTimeout(300)
await page.screenshot({ path: join(shots, '12f-review-from-history.png') })
await page.keyboard.press('Escape')
await page.getByRole('heading', { name: 'Auto-approve' }).waitFor()
await page.locator('[aria-label="Mode"]').getByText('Off', { exact: true }).click()

await page.getByRole('button', { name: 'Cleanup' }).click()
await page.getByRole('heading', { name: 'Cleanup' }).waitFor()
await page.getByText('old-merged').waitFor({ timeout: 20_000 })
await page.waitForTimeout(500)
await page.screenshot({ path: join(shots, '15-cleanup.png') })

await page.getByRole('button', { name: 'All worktrees' }).click()
await page.getByRole('heading', { name: 'All worktrees' }).waitFor()
await page.waitForTimeout(800)
await page.screenshot({ path: join(shots, '16-all-worktrees.png') })
// All projects: every pull request and every branch, one heading per repository.
await page.getByRole('button', { name: 'All pull requests' }).click()
await page.getByRole('heading', { name: 'All pull requests' }).waitFor()
await page
  .locator('[data-pr]')
  .first()
  .waitFor({ timeout: 20_000 })
  .catch(() => {})
await page.waitForTimeout(600)
await page.screenshot({ path: join(shots, '16b-all-pulls.png') })
// Projects only on All pull requests and All branches, kept for next time.
await page.getByRole('switch', { name: 'Projects only' }).click()
if ((await page.evaluate(() => localStorage.getItem('ps:pulls-projects-only'))) !== '1')
  throw new Error('Projects only was not kept on pull requests')
await page.getByRole('switch', { name: 'Projects only' }).click()
await page.getByRole('button', { name: 'All branches' }).click()
await page.getByRole('heading', { name: 'All branches' }).waitFor()
await page.locator('[data-branch]').first().waitFor({ timeout: 20_000 })
await page.waitForTimeout(600)
await page.getByRole('switch', { name: 'Projects only' }).waitFor()
await page.screenshot({ path: join(shots, '16c-all-branches.png') })
// Search comes first, then a repository picker that narrows the list to one repository.
await page.getByRole('button', { name: 'Repository', exact: true }).click()
await page.getByRole('textbox', { name: 'Find a repository' }).fill('docs')
await page.getByRole('menuitemradio', { name: /acme\/docs/ }).waitFor()
await page.waitForTimeout(250)
await page.screenshot({ path: join(shots, '16e-repo-picker.png') })
await page.getByRole('menuitemradio', { name: /acme\/docs/ }).click()
await page.getByRole('button', { name: 'Switch branch' }).waitFor()
await page.waitForTimeout(300)
await page.screenshot({ path: join(shots, '16f-one-repo.png') })
await page.getByRole('button', { name: 'Repository', exact: true }).click()
await page.getByRole('menuitemradio', { name: 'All repositories' }).click()
// Collapse all folds every repository at once; Expand all opens them again.
await page.getByRole('button', { name: 'Collapse all' }).click()
if (await page.locator('[data-branch]').count()) throw new Error('Collapse all left branches showing')
await page.screenshot({ path: join(shots, '16d-all-branches-collapsed.png') })
await page.getByRole('button', { name: 'Expand all' }).click()
await page.locator('[data-branch]').first().waitFor()
await page.getByRole('button', { name: 'Settings' }).click()
await page.waitForTimeout(400)
await page.screenshot({ path: join(shots, '11-settings.png') })
await page.getByRole('tab', { name: 'Appearance' }).click()
await page.waitForTimeout(300)
await page.screenshot({ path: join(shots, '11b-settings-appearance.png') })
// The theme is picked from a menu of styles.
const pickStyle = async (label) => {
  await page.getByRole('button', { name: 'Theme', exact: true }).click()
  await page.getByRole('menuitemradio', { name: new RegExp(`^${label}`) }).click()
}
// Interface size zooms the whole window; code size changes only the code.
const ratio = () => page.evaluate(() => window.devicePixelRatio)
const ratioBefore = await ratio()
await page.getByRole('group', { name: 'Code size' }).scrollIntoViewIfNeeded()
await page.getByRole('button', { name: 'Larger code size' }).click()
await page.getByRole('button', { name: 'Larger interface size' }).click()
await page.waitForFunction((r) => window.devicePixelRatio > r, ratioBefore)
await page.waitForTimeout(300)
await page.screenshot({ path: join(shots, '11h-sizes.png') })
await page.getByRole('button', { name: 'Smaller interface size' }).click()
await page.waitForFunction((r) => Math.abs(window.devicePixelRatio - r) < 0.01, ratioBefore)
await page.getByRole('button', { name: 'Smaller code size' }).click()
// The window frame follows the mode picked here.
const frameMode = () => electronApp.evaluate(({ nativeTheme }) => nativeTheme.themeSource)
const startMode = await frameMode()
for (const mode of ['light', 'dark']) {
  await page.locator(`#settings-theme-${mode}`).click()
  await page.waitForTimeout(200)
  if ((await frameMode()) !== mode) throw new Error(`The window frame did not turn ${mode}: ${await frameMode()}`)
}
await page.locator(`#settings-theme-${startMode}`).click()
// The Mono theme's wide letters must still fit the pull request rows.
await pickStyle('Mono')
await page.keyboard.press('Escape')
await page.getByRole('button', { name: 'Needs you' }).click()
await page.setViewportSize({ width: 1100, height: 780 })
await page.waitForTimeout(500)
await page.screenshot({ path: join(shots, '2m-inbox-mono.png') })
{
  const overlaps = await page.locator('li').evaluateAll((rows) =>
    rows.flatMap((row) => {
      const pill = row.querySelector('button > span:nth-of-type(1) [data-slot="badge"], button > span:nth-of-type(1) span')
      const text = row.querySelector('button > div')
      if (!pill || !text) return []
      return pill.getBoundingClientRect().left < text.getBoundingClientRect().right - 1 ? [row.textContent?.slice(0, 40)] : []
    }),
  )
  if (overlaps.length) throw new Error(`Review status runs over the title: ${overlaps.join(' | ')}`)
}
await page.setViewportSize({ width: 1180, height: 780 })
await page.getByRole('button', { name: 'Settings' }).click()
await page.getByRole('tab', { name: 'Appearance' }).click()
await pickStyle('GitHub')
await page.getByRole('tab', { name: 'Merging' }).click()
await page.waitForTimeout(300)
await page.screenshot({ path: join(shots, '11c-settings-merging.png') })
await page.getByRole('button', { name: 'Sort and group projects' }).click()
await page.getByRole('menuitem', { name: /Sort by/ }).hover()
await page.getByRole('menuitemradio', { name: /Recently opened/ }).waitFor()
await page.waitForTimeout(300)
await page.screenshot({ path: join(shots, '11d-sort-projects.png') })
await page.keyboard.press('Escape')

// Folders of the same repository sit together under it; any row can be dragged into a new place.
await page.evaluate(async (root) => {
  await window.prSift.invoke('projects:add', [`${root}/shop-copy`, `${root}/docs`])
}, projects)
await page.getByTitle('acme/shop').waitFor()
const sortIds = () => page.locator('[data-sort-id]').evaluateAll((rows) => rows.map((r) => r.dataset.sortId))
if ((await sortIds())[0] !== 'acme/docs') throw new Error(`Expected docs first by name, got ${await sortIds()}`)
const from = await page.getByRole('button', { name: 'docs', exact: true }).boundingBox()
const to = await page.getByTitle('acme/shop').boundingBox()
await page.mouse.move(from.x + 40, from.y + from.height / 2)
await page.mouse.down()
for (let i = 1; i <= 12; i++) await page.mouse.move(from.x + 40, from.y + from.height / 2 + ((to.y + to.height - from.y) * i) / 12)
await page.mouse.move(from.x + 40, to.y + to.height + 30)
await page.waitForTimeout(250)
await page.screenshot({ path: join(shots, '18-dragging-project.png') })
await page.mouse.up()
if ((await sortIds())[0] !== 'acme/shop') throw new Error(`Dragging docs below shop did not stick: ${await sortIds()}`)
await page.getByRole('button', { name: 'Sort and group projects' }).click()
await page.getByRole('menuitem', { name: /Sort by/ }).hover()
await page
  .getByRole('menuitemradio', { name: /Custom/ })
  .and(page.locator('[data-state=checked]'))
  .waitFor()
await page.keyboard.press('Escape')
// Grouped by owner, each owner gets a heading.
await page.getByRole('button', { name: 'Sort and group projects' }).click()
await page.getByRole('menuitem', { name: /Group by/ }).hover()
await page.getByRole('menuitemradio', { name: 'Owner' }).click()
await page.getByRole('button', { name: /^acme/ }).first().waitFor()
await page.waitForTimeout(250)
await page.screenshot({ path: join(shots, '11e-group-by-owner.png') })
// Under an owner the projects sit indented.
const ownerPad = await page
  .locator('[data-sort-id] button')
  .first()
  .evaluate((b) => getComputedStyle(b).paddingLeft)
if (ownerPad !== '30px') throw new Error(`Projects under an owner are not indented: ${ownerPad}`)
// An owner's heading shows a grip under the pointer, so whole owners can be dragged into order.
await page.locator('[data-owner-sort-id] button').first().hover()
await page.waitForTimeout(300)
if (
  (await page
    .locator('[data-owner-sort-id] button svg.cursor-grab')
    .first()
    .evaluate((g) => getComputedStyle(g).opacity)) !== '1'
)
  throw new Error('The owner heading shows no grip')
await page.screenshot({ path: join(shots, '11e2-owner-grip.png') })
await page.getByRole('button', { name: 'Sort and group projects' }).click()
await page.getByRole('menuitem', { name: /Group by/ }).hover()
await page.getByRole('menuitemradio', { name: 'Repository' }).click()
await page.keyboard.press('Escape')
// Show › Branch name hides the branch beside each folder of a repository.
await page.getByRole('button', { name: 'Sort and group projects' }).click()
await page.getByRole('menuitem', { name: 'Show' }).hover()
await page.getByRole('menuitemcheckbox', { name: 'Branch name' }).waitFor()
await page.waitForTimeout(300)
await page.screenshot({ path: join(shots, '11f-project-menu-show.png') })
await page.getByRole('menuitemcheckbox', { name: 'Branch name' }).click()
await page.keyboard.press('Escape')
await page.waitForTimeout(200)
await page.screenshot({ path: join(shots, '11g-branch-hidden.png') })
await page.getByRole('button', { name: 'Sort and group projects' }).click()
await page.getByRole('menuitem', { name: 'Show' }).hover()
await page.getByRole('menuitemcheckbox', { name: 'Branch name' }).click()
// Escape closes the submenu first, then the menu.
await page.keyboard.press('Escape')
await page.keyboard.press('Escape')
await page.locator('[role=menu]').first().waitFor({ state: 'detached' })
// The sidebar is as wide as you drag it.
const edge = await page.getByRole('separator', { name: 'Resize the sidebar' }).boundingBox()
await page.mouse.move(edge.x + edge.width / 2, edge.y + 200)
await page.mouse.down()
await page.mouse.move(edge.x + 90, edge.y + 200, { steps: 6 })
await page.mouse.up()
const navWidth = await page.locator('nav[aria-label="Sections"]').evaluate((n) => n.getBoundingClientRect().width)
if (navWidth < 300) throw new Error(`The sidebar did not widen: ${navWidth}`)
await page.waitForTimeout(250)
await page.screenshot({ path: join(shots, '19-grouped-wide-sidebar.png') })
// Grips stay hidden until the pointer is on that row.
const gripOpacity = (name) =>
  page
    .getByRole('button', { name, exact: true })
    .locator('svg.cursor-grab')
    .evaluate((g) => getComputedStyle(g).opacity)
await page.getByRole('button', { name: 'docs', exact: true }).hover()
await page.waitForTimeout(300)
if ((await gripOpacity('docs')) !== '1') throw new Error('The grip does not show on the hovered row')
if (
  (await page
    .getByTitle('acme/shop')
    .locator('svg.cursor-grab')
    .evaluate((g) => getComputedStyle(g).opacity)) !== '0'
)
  throw new Error('A grip shows on a row the pointer is not on')
await page.screenshot({ path: join(shots, '19b-grip-on-hover.png') })
// A short project list never scrolls, sideways or down.
const listOverflow = await page
  .locator('[data-sort-id]')
  .first()
  .evaluate((row) => {
    const list = row.closest('.overflow-y-auto')
    return { x: list.scrollWidth - list.clientWidth, y: list.scrollHeight - list.clientHeight }
  })
if (listOverflow.x > 0 || listOverflow.y > 0) throw new Error(`The project list scrolls: ${JSON.stringify(listOverflow)}`)
// A long list scrolls down with a slim scrollbar that shows only under the pointer, and never sideways.
await page.evaluate(async (root) => {
  await window.prSift.invoke(
    'projects:add',
    Array.from({ length: 8 }, (_, i) => `${root}/r${i}`),
  )
}, projects)
await page.getByRole('button', { name: 'r7', exact: true }).waitFor()
await page.getByRole('button', { name: 'r3', exact: true }).hover()
await page.waitForTimeout(300)
const longList = await page
  .locator('[data-sort-id]')
  .first()
  .evaluate((row) => {
    const list = row.closest('.overflow-y-auto')
    return { x: list.scrollWidth - list.clientWidth }
  })
if (longList.x > 0) throw new Error(`The project list scrolls sideways: ${longList.x}px`)
await page.screenshot({ path: join(shots, '19c-many-projects.png') })
await page.mouse.move(700, 400)
await page.mouse.move(600, 400)
await page.getByRole('separator', { name: 'Resize the sidebar' }).dblclick()
await page.getByRole('button', { name: 'Hide the sidebar' }).click()
await page.getByRole('button', { name: 'Needs you' }).click()
await page.waitForTimeout(400)
await page.screenshot({ path: join(shots, '17-sidebar-collapsed.png') })
// In the rail each project icon keeps its square shape.
const railIcon = await page
  .locator('[data-sort-id] button')
  .first()
  .evaluate((b) => b.querySelector('img, span').getBoundingClientRect())
if (Math.round(railIcon.width) !== Math.round(railIcon.height))
  throw new Error(`A rail icon is squeezed: ${railIcon.width}x${railIcon.height}`)
await page.getByRole('button', { name: 'Show the sidebar' }).click()

// A busy rule, to check the list stays easy to read.
await page.evaluate(async () => {
  const { config } = await window.prSift.invoke('autoapprove:status')
  const rule = {
    ...config.rules[0],
    name: 'vue-port-rule',
    repos: ['acme/shop'],
    baseBranches: ['main', 'master'],
    labels: ['bug', 'ui-style', 'vue-port'],
    authors: ['teammate', 'octo-test', 'sam', 'lee', 'kim', 'ana', 'omar'],
    paths: [],
    blockedPaths: ['**/composer.json'],
    requireChecks: false,
  }
  await window.prSift.invoke('autoapprove:save', { ...config, rules: [rule, ...config.rules] })
})
await page.getByRole('button', { name: 'Needs you' }).click()
await page.getByRole('button', { name: 'Auto-approve' }).click()
await page.getByText('vue-port-rule').waitFor()
await page.waitForTimeout(600)
await page.screenshot({ path: join(shots, '12e-auto-approve-list-busy.png') })

// Signing out leaves nothing behind: signing in again starts from a clean app.
await electronApp.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.send('menu:command', 'account'))
await page.getByRole('button', { name: 'Sign out' }).click()
await page.getByText('Sign in with GitHub').waitFor()
await page.waitForTimeout(500)
const left = await page.evaluate(async () => ({
  local: Object.keys(localStorage).length,
  projects: (await window.prSift.invoke('projects:list')).length,
  rules: (await window.prSift.invoke('autoapprove:status')).config.rules.length,
  settings: Object.keys(await window.prSift.invoke('store:get', ['appearance', 'settings', 'reviewSettings'])).length,
}))
if (left.local || left.projects || left.settings) throw new Error(`Sign out left data behind: ${JSON.stringify(left)}`)
await page.getByLabel('Personal access token').fill('ghp_example_token_for_smoke_test')
await page.getByRole('button', { name: 'Sign in', exact: true }).click()
await page.getByRole('heading', { name: 'Pick your style' }).waitFor()
await page.screenshot({ path: join(shots, '20-after-sign-out.png') })

await electronApp.close()
if (errors.length) {
  console.error('Console errors:\n' + errors.join('\n'))
  process.exit(1)
}
console.log('Smoke run passed')
