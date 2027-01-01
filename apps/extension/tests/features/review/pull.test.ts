import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchProbe, loadPr, prefetchPr, takePrefetched } from '../../../src/features/review/pull'
import { setEarlyDiff } from '../../../src/lib/earlyDiff'
import { installChrome } from '../../helpers/chrome'
import { PR, SAMPLE_DIFF } from '@pr-sift/core/testing'
import { hashText } from '@pr-sift/core'

function mockFetch(handler: (url: string) => Response | Promise<Response>) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => handler(String(url))),
  )
}

const pageHtml = '<html><body><h1 class="js-issue-title">  Add shipment parsing  </h1></body></html>'

describe('loadPr', () => {
  beforeEach(() => {
    installChrome()
  })
  afterEach(() => vi.unstubAllGlobals())

  it('reads the diff and title with the signed-in session', async () => {
    mockFetch((url) => (url.endsWith('.diff') ? new Response(SAMPLE_DIFF) : new Response(pageHtml)))
    const result = await loadPr(PR)
    expect(result.via).toBe('session')
    expect(result.info.title).toBe('Add shipment parsing')
    expect(result.files).toHaveLength(5)
    expect(result.signature).toBeTruthy()
  })

  it('reads the author, branches, state and description from the page', async () => {
    const payload = {
      payload: {
        pullRequestsLayoutRoute: {
          pullRequest: { author: { login: 'sam' }, baseBranch: 'main', headBranch: 'feat/ship', commitsCount: 3, state: 'OPEN' },
        },
      },
    }
    const html = `<html><body><h1 class="js-issue-title">Ship it</h1>
      <script type="application/json" data-target="react-app.embeddedData">${JSON.stringify(payload)}</script>
      <rails-partial data-partial-name="pullRequestsConversationsRoute.Body"><div class="comment-body js-comment-body"><p>Why we ship</p></div></rails-partial>
      <div class="comment-body js-comment-body"><p>A later comment</p></div></body></html>`
    mockFetch((url) => (url.endsWith('.diff') ? new Response(SAMPLE_DIFF) : new Response(html)))
    const { info } = await loadPr(PR)
    expect(info).toEqual({
      title: 'Ship it',
      author: 'sam',
      base: 'main',
      head: 'feat/ship',
      commits: 3,
      state: 'open',
      descriptionHtml: '<p>Why we ship</p>',
    })
  })

  it('reads the description from either of the two pages GitHub serves, and knows when there is none', async () => {
    const newer = (description: unknown) =>
      `<html><body><script type="application/json" data-target="react-app.embeddedData">${JSON.stringify({
        payload: {
          pullRequestsLayoutRoute: { pullRequest: { author: { login: 'sam' }, state: 'OPEN' } },
          pullRequestsOverviewIndexRoute: { description },
        },
      })}</script></body></html>`
    const older = (body: string) =>
      `<html><body><rails-partial data-partial-name="pullRequestsConversationsRoute.Body"><div class="js-comment-body">${body}</div></rails-partial></body></html>`
    const read = async (page: Response) => {
      mockFetch((url) => (url.endsWith('.diff') ? new Response(SAMPLE_DIFF) : page))
      return (await loadPr(PR)).info.descriptionHtml
    }
    expect(await read(new Response(newer('<p>Why we ship</p>')))).toBe('<p>Why we ship</p>')
    expect(await read(new Response(newer('')))).toBe('')
    expect(await read(new Response(older('<p>Why we ship</p>')))).toBe('<p>Why we ship</p>')
    expect(await read(new Response(older('<p><em> No description provided. </em></p>')))).toBe('')
    expect(await read(new Response('', { status: 500 }))).toBeUndefined()
  })

  it('falls back to the background worker when the page fetch is blocked', async () => {
    installChrome((message) =>
      message.type === 'text' ? { ok: true, status: 200, url: 'u', text: SAMPLE_DIFF } : { ok: false, status: 401, data: {} },
    )
    mockFetch((url) => {
      if (url.endsWith('.diff')) throw new TypeError('Failed to fetch')
      return new Response(pageHtml)
    })
    const result = await loadPr(PR)
    expect(result.via).toBe('session')
    expect(result.files).toHaveLength(5)
  })

  it('explains what to do when nothing works and there is no token', async () => {
    installChrome(() => ({ ok: false, status: 0, url: 'u', text: '', error: 'blocked' }))
    mockFetch(() => {
      throw new TypeError('Failed to fetch')
    })
    await expect(loadPr(PR)).rejects.toThrow(/Add a token/)
  })

  it('uses the API when the session fails and a token exists', async () => {
    const { store, sent } = installChrome((message) => {
      const path = (message as unknown as { path?: string }).path ?? ''
      if (message.type === 'text') return { ok: false, status: 0, url: 'u', text: '', error: 'blocked' }
      if (path.includes('/files')) {
        return {
          ok: true,
          status: 200,
          data: [
            { filename: 'a.php', status: 'modified', additions: 1, deletions: 0, patch: '@@ -1 +1 @@\n+x', sha: 'blob1', blob_url: 'b' },
          ],
        }
      }
      return {
        ok: true,
        status: 200,
        data: {
          title: 'API title',
          changed_files: 1,
          head: { sha: 'head1', ref: 'feat/x' },
          base: { ref: 'main' },
          user: { login: 'sam' },
          commits: 2,
          state: 'closed',
          merged: true,
          body_html: '<p>Body</p>',
        },
      }
    })
    store.token = 'ghp_test'
    mockFetch(() => {
      throw new TypeError('Failed to fetch')
    })
    const result = await loadPr(PR)
    expect(result.via).toBe('api')
    expect(result.info).toEqual({
      title: 'API title',
      author: 'sam',
      base: 'main',
      head: 'feat/x',
      commits: 2,
      changedFiles: 1,
      state: 'merged',
      descriptionHtml: '<p>Body</p>',
    })
    expect(sent.find((m) => m.path === '/repos/o/r/pulls/7')?.accept).toBe('application/vnd.github.html+json')
    expect(result.files[0]).toMatchObject({ filename: 'a.php', hash: hashText('@@ -1 +1 @@\n+x') })
    expect(result.signature).toBe('head1')
  })

  it('gives a file the same fingerprint over the API as over the session, so viewed marks survive a fallback', async () => {
    const patch = '@@ -1 +1 @@\n-old\n+new'
    const diff = `diff --git a/a.php b/a.php\nindex 1111111..2222222 100644\n--- a/a.php\n+++ b/a.php\n${patch}\n`
    installChrome((message) =>
      message.type === 'text' ? { ok: true, status: 200, url: 'u', text: diff } : { ok: false, status: 401, data: {} },
    )
    mockFetch(() => new Response(pageHtml))
    const session = await loadPr(PR)

    const { store } = installChrome((message) => {
      const path = (message as unknown as { path?: string }).path ?? ''
      if (message.type === 'text') return { ok: false, status: 0, url: 'u', text: '', error: 'blocked' }
      if (path.includes('/files'))
        return {
          ok: true,
          status: 200,
          data: [{ filename: 'a.php', status: 'modified', additions: 1, deletions: 1, patch, sha: 'blob2', blob_url: 'b' }],
        }
      return { ok: true, status: 200, data: { title: 'T', changed_files: 1, head: { sha: 'h' } } }
    })
    store.token = 'ghp_test'
    mockFetch(() => {
      throw new TypeError('Failed to fetch')
    })
    const api = await loadPr(PR)
    expect(api.via).toBe('api')
    expect(api.files[0]!.hash).toBe(session.files[0]!.hash)
  })
})

describe('loading on a poor connection', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  const COUNT = 1150
  const apiPage = (page: number) =>
    Array.from({ length: Math.min(100, COUNT - (page - 1) * 100) }, (_, i) => ({
      filename: `f${(page - 1) * 100 + i}.ts`,
      status: 'modified',
      additions: 1,
      deletions: 0,
      patch: '@@ -1 +1 @@\n+x',
      sha: 's',
      blob_url: 'b',
    }))

  /** Only the API answers, and `broken` decides which pages of the file list get lost. */
  function bigPull(broken: (page: number) => boolean) {
    const asked: number[] = []
    const fake = installChrome((message) => {
      if (message.type === 'text') return { ok: false, status: 406, url: 'u', text: '' }
      const page = Number(/[?&]page=(\d+)/.exec(String(message.path))?.[1])
      if (!page) return { ok: true, status: 200, data: { title: 'Big', changed_files: COUNT, head: { sha: 'h1' } } }
      asked.push(page)
      return broken(page) ? { ok: false, status: 0, failure: 'network', data: {} } : { ok: true, status: 200, data: apiPage(page) }
    })
    fake.store.token = 'ghp_test'
    mockFetch(() => new Response('', { status: 406 }))
    return asked
  }

  const outcome = async (task: Promise<unknown>) => {
    const settled = task.then(
      (value) => value,
      (e: unknown) => e,
    )
    await vi.advanceTimersByTimeAsync(10_000)
    return settled
  }

  it('asks again for a page of files that got lost, and keeps the files in order', async () => {
    const lost = new Set([3, 7])
    bigPull((page) => lost.delete(page))
    const result = (await outcome(loadPr(PR))) as Awaited<ReturnType<typeof loadPr>>
    expect(result.files.map((f) => f.filename)).toEqual(Array.from({ length: COUNT }, (_, i) => `f${i}.ts`))
  })

  it('fails rather than show part of the files, then asks only for what is missing', async () => {
    let broken = true
    const asked = bigPull((page) => broken && page === 3)
    expect(await outcome(loadPr(PR))).toMatchObject({ failure: 'network' })
    const arrived = new Set(asked.filter((page) => page !== 3))
    asked.length = 0
    broken = false
    const result = (await outcome(loadPr(PR))) as Awaited<ReturnType<typeof loadPr>>
    expect(result.files).toHaveLength(COUNT)
    expect(asked).toContain(3)
    expect(asked.filter((page) => arrived.has(page))).toEqual([])
  })

  it('names the connection as the problem instead of asking for a token', async () => {
    installChrome(() => ({ ok: false, status: 0, failure: 'timeout', url: 'u', text: '' }))
    mockFetch(() => new Response(pageHtml))
    expect(await outcome(loadPr(PR))).toMatchObject({ failure: 'timeout' })
  })

  it('never shows the message Chrome gives when it stops the background worker', async () => {
    const { chrome, store } = installChrome()
    store.token = 'ghp_test'
    chrome.runtime.sendMessage.mockImplementation((_message, callback) => {
      const runtime = chrome.runtime as { lastError?: { message: string } }
      runtime.lastError = { message: 'A listener indicated an asynchronous response by returning true, but the message channel closed' }
      callback?.(undefined)
      runtime.lastError = undefined
    })
    mockFetch(() => {
      throw new TypeError('Failed to fetch')
    })
    const error = await outcome(loadPr(PR))
    expect(error).toMatchObject({ failure: 'interrupted' })
    expect((error as Error).message).not.toMatch(/listener|channel/)
  })
})

describe('reading the diff', () => {
  afterEach(() => vi.unstubAllGlobals())

  const diffOk = (message: { type: string }) =>
    message.type === 'text' ? { ok: true, status: 200, url: 'u', text: SAMPLE_DIFF } : { ok: false, status: 401, data: {} }

  it('asks the background worker first, so the page does not try the redirect it cannot follow', async () => {
    const { sent } = installChrome(diffOk)
    const urls: string[] = []
    mockFetch((url) => {
      urls.push(url)
      return new Response(pageHtml)
    })
    const result = await loadPr(PR)
    expect(result.files).toHaveLength(5)
    expect(sent.find((m) => m.type === 'text')?.url).toBe('https://github.com/o/r/pull/7.diff')
    expect(urls.some((u) => u.endsWith('.diff'))).toBe(false)
  })

  it('uses the diff the early script already started for this pull request, once', async () => {
    const { sent } = installChrome()
    mockFetch(() => new Response(pageHtml))
    setEarlyDiff({ base: '/o/r/pull/7', at: Date.now(), text: Promise.resolve(SAMPLE_DIFF) })
    expect((await loadPr(PR)).files).toHaveLength(5)
    expect(sent.filter((m) => m.type === 'text')).toHaveLength(0)
    setEarlyDiff({ base: '/o/r/pull/8', at: Date.now(), text: Promise.resolve(SAMPLE_DIFF) })
    mockFetch((url) => (url.endsWith('.diff') ? new Response(SAMPLE_DIFF + '\n+x') : new Response(pageHtml)))
    await loadPr(PR)
    expect(sent.filter((m) => m.type === 'text')).toHaveLength(1)
  })

  it('falls back to a normal read when the early script got nothing', async () => {
    installChrome(diffOk)
    mockFetch(() => new Response(pageHtml))
    setEarlyDiff({ base: '/o/r/pull/7', at: Date.now(), text: Promise.resolve(null) })
    expect((await loadPr(PR)).files).toHaveLength(5)
  })

  it('hands a prefetched load to the review once and starts it only once', async () => {
    const { sent } = installChrome(diffOk)
    mockFetch(() => new Response(pageHtml))
    prefetchPr(PR)
    prefetchPr(PR)
    const result = await takePrefetched(PR)
    expect(result?.files).toHaveLength(5)
    expect(sent.filter((m) => m.type === 'text')).toHaveLength(1)
    expect(takePrefetched(PR)).toBeNull()
  })
})

describe('fetchProbe', () => {
  afterEach(() => vi.unstubAllGlobals())

  const pageWith = (state: string) =>
    `<html><body><script type="application/json" data-target="react-app.embeddedData">${JSON.stringify({
      payload: { pullRequestsLayoutRoute: { pullRequest: { state } } },
    })}</script></body></html>`

  it('changes the signature when the diff changes', async () => {
    installChrome()
    mockFetch((url) => (url.endsWith('.diff') ? new Response(SAMPLE_DIFF) : new Response(pageWith('OPEN'))))
    const a = await fetchProbe(PR, 'session')
    mockFetch((url) => (url.endsWith('.diff') ? new Response(SAMPLE_DIFF + '\n+x') : new Response(pageWith('OPEN'))))
    const b = await fetchProbe(PR, 'session')
    expect(a.signature).not.toBe(b.signature)
  })

  it('reports the state from the page, so a merge or close shows up', async () => {
    installChrome()
    mockFetch((url) => (url.endsWith('.diff') ? new Response(SAMPLE_DIFF) : new Response(pageWith('MERGED'))))
    expect((await fetchProbe(PR, 'session')).state).toBe('merged')
    mockFetch((url) => (url.endsWith('.diff') ? new Response(SAMPLE_DIFF) : new Response(pageWith('CLOSED'))))
    expect((await fetchProbe(PR, 'session')).state).toBe('closed')
  })

  it('uses the head commit and the state when reading through the API', async () => {
    installChrome(() => ({ ok: true, status: 200, data: { head: { sha: 'abc' }, state: 'closed', merged: true } }))
    expect(await fetchProbe(PR, 'api')).toEqual({ signature: 'abc', headSha: 'abc', state: 'merged' })
  })
})
