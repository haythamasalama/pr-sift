import { afterEach, describe, expect, it, vi } from 'vitest'
import { PR, SAMPLE_DIFF } from '@pr-sift/core/testing'
import { usePullRequest } from '../../../src/features/review/usePullRequest'
import { cachePr, readCachedPr } from '../../../src/features/review/prCache'
import { loadPr } from '../../../src/features/review/pull'
import { installChrome } from '../../helpers/chrome'

const EXTRA_FILE = `diff --git a/new.md b/new.md
new file mode 100644
--- /dev/null
+++ b/new.md
@@ -0,0 +1 @@
+hello
`

const pageHtml = '<html><body><h1 class="js-issue-title">Fresh title</h1></body></html>'

function serve(diff: string) {
  let release = () => {}
  const gate = new Promise<void>((resolve) => (release = resolve))
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      await gate
      return String(url).endsWith('.diff') ? new Response(diff) : new Response(pageHtml)
    }),
  )
  return release
}

describe('usePullRequest', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('shows a saved copy at once and keeps it when nothing changed', async () => {
    installChrome()
    serve(SAMPLE_DIFF)()
    await cachePr(PR, { ...(await loadPr(PR)), info: { title: 'Saved title' } })
    const release = serve(SAMPLE_DIFF)
    const pull = usePullRequest()
    const loading = pull.load(PR)
    await vi.waitFor(() => expect(pull.status.value).toBe('ready'))
    expect(pull.info.value?.title).toBe('Saved title')
    const files = pull.files.value
    release()
    await loading
    expect(pull.info.value?.title).toBe('Fresh title')
    expect(pull.files.value).toBe(files)
    expect(pull.outdated.value).toBe(false)
  })

  it('marks a saved copy as outdated and refreshes from the load it already has', async () => {
    installChrome()
    serve(SAMPLE_DIFF)()
    await cachePr(PR, await loadPr(PR))
    serve(SAMPLE_DIFF + EXTRA_FILE)()
    const pull = usePullRequest()
    await pull.load(PR)
    expect(pull.outdated.value).toBe(true)
    expect(await pull.hasUpdate(PR)).toBe(true)
    const fetches = vi.mocked(fetch).mock.calls.length
    const summary = await pull.refresh(PR)
    expect(vi.mocked(fetch).mock.calls.length).toBe(fetches)
    expect(summary?.added).toBe(1)
    expect(pull.outdated.value).toBe(false)
    expect((await readCachedPr(PR))?.signature).toBe((await loadPr(PR)).signature)
  })

  it('saves a fresh load for next time', async () => {
    installChrome()
    serve(SAMPLE_DIFF)()
    const pull = usePullRequest()
    await pull.load(PR)
    expect(pull.status.value).toBe('ready')
    await vi.waitFor(async () => expect((await readCachedPr(PR))?.files).toHaveLength(5))
  })

  it('keeps showing the saved copy when the fresh load fails', async () => {
    installChrome()
    serve(SAMPLE_DIFF)()
    await cachePr(PR, await loadPr(PR))
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('offline')
      }),
    )
    const pull = usePullRequest()
    await pull.load(PR)
    expect(pull.status.value).toBe('ready')
    expect(pull.files.value).toHaveLength(5)
  })

  it('says the connection dropped at once, and shows the review if the request still gets through', async () => {
    installChrome()
    const release = serve(SAMPLE_DIFF)
    const pull = usePullRequest()
    const loading = pull.load(PR)
    pull.lostConnection()
    expect(pull.status.value).toBe('error')
    expect(pull.problem.value?.kind).toBe('offline')
    release()
    await loading
    expect(pull.status.value).toBe('ready')
    expect(pull.problem.value).toBeNull()
  })

  it('keeps the message on screen during a quiet retry', async () => {
    installChrome(() => ({ ok: false, status: 0, failure: 'timeout', url: 'u', text: '' }))
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(pageHtml)),
    )
    const pull = usePullRequest()
    await pull.load(PR)
    expect(pull.problem.value?.kind).toBe('timeout')
    installChrome()
    const release = serve(SAMPLE_DIFF)
    const retry = pull.load(PR, { quiet: true })
    expect(pull.status.value).toBe('error')
    release()
    await retry
    expect(pull.status.value).toBe('ready')
    expect(pull.files.value).toHaveLength(5)
  })

  it('fills in the author and the head commit later when the page could not be read at first', async () => {
    installChrome()
    const page = `<html><body><script type="application/json" data-target="react-app.embeddedData">${JSON.stringify({
      payload: { pullRequestsLayoutRoute: { pullRequest: { author: { login: 'sam' }, state: 'OPEN' } } },
      headSha: 'a'.repeat(40),
    })}</script></body></html>`
    let pageWorks = false
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (String(url).endsWith('.diff')) return new Response(SAMPLE_DIFF)
        if (!pageWorks) throw new TypeError('Failed to fetch')
        return new Response(page)
      }),
    )
    const pull = usePullRequest()
    await pull.load(PR)
    expect(pull.info.value?.author).toBeUndefined()
    pageWorks = true
    expect(await pull.hasUpdate(PR)).toBe(false)
    expect(pull.info.value?.author).toBe('sam')
    expect(pull.headSha.value).toBe('a'.repeat(40))
  })

  const pageWithHead = (sha: string) => `<html><body><script type="application/json">{"headSha":"${sha.repeat(40)}"}</script></body></html>`
  function serveVersion(diff: string, sha: string) {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => new Response(String(url).endsWith('.diff') ? diff : pageWithHead(sha))),
    )
  }

  it('takes a push that changes no file without a word, once', async () => {
    installChrome()
    serveVersion(SAMPLE_DIFF, 'a')
    const pull = usePullRequest()
    await pull.load(PR)
    const files = pull.files.value
    serveVersion(SAMPLE_DIFF.replace('index 111..222', 'index 1111..2222'), 'b')
    expect(await pull.hasUpdate(PR)).toBe(false)
    expect(pull.headSha.value).toBe('b'.repeat(40))
    expect(pull.files.value).toBe(files)
    const fetches = vi.mocked(fetch).mock.calls.length
    expect(await pull.hasUpdate(PR)).toBe(false)
    // Only the check itself, the diff and the page, and no second load.
    expect(vi.mocked(fetch).mock.calls.length - fetches).toBe(2)
  })

  it('tells of a push that changes a file', async () => {
    installChrome()
    serveVersion(SAMPLE_DIFF, 'a')
    const pull = usePullRequest()
    await pull.load(PR)
    serveVersion(SAMPLE_DIFF + EXTRA_FILE, 'b')
    expect(await pull.hasUpdate(PR)).toBe(true)
    expect((await pull.refresh(PR))?.addedNames).toEqual(['new.md'])
  })

  it('opens a saved copy without a notice when only its commit is old', async () => {
    installChrome()
    serveVersion(SAMPLE_DIFF, 'a')
    await cachePr(PR, await loadPr(PR))
    serveVersion(SAMPLE_DIFF.replace('index 111..222', 'index 1111..2222'), 'b')
    const pull = usePullRequest()
    await pull.load(PR)
    expect(pull.outdated.value).toBe(false)
    expect(pull.headSha.value).toBe('b'.repeat(40))
  })
})
