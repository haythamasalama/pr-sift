import { afterEach, describe, expect, it, vi } from 'vitest'
import { codeUrl, fetchBranches, inBatches, loadTree, readFile, readMarkdown, searchCode } from '../../../src/features/code/source'
import { NeedsTokenError } from '../../../src/features/review/pull'
import { README_HTML, SHOP, fakeGithub } from '../../helpers/githubCode'

const repo = { owner: 'acme', repo: 'shop' }
const root = { kind: 'root', rest: '' } as const
const names = (files: { filename: string }[]) => files.map((f) => f.filename)

afterEach(() => vi.unstubAllGlobals())

describe('loadTree', () => {
  it('reads the default branch in one round of requests', async () => {
    const { asked } = fakeGithub()
    const tree = await loadTree(repo, root)
    expect(tree).toMatchObject({ ref: 'main', defaultBranch: 'main', at: 'commit-main', path: '' })
    expect(names(tree.files)).toEqual(Object.keys(SHOP))
    expect(tree.sizes.get('README.md')).toBe(SHOP['README.md']!.length)
    expect(asked).toHaveLength(3)
  })

  it('finds where a branch name with slashes ends', async () => {
    fakeGithub({ main: SHOP, 'feat/cart': SHOP })
    expect(await loadTree(repo, { kind: 'tree', rest: 'feat/cart/app/Cart' })).toMatchObject({
      ref: 'feat/cart',
      at: 'commit-feat/cart',
      path: 'app/Cart',
      defaultBranch: 'main',
    })
  })

  it('reads a repository GitHub cuts short folder by folder, leaving out submodules', async () => {
    const { override } = fakeGithub()
    const tree = (path: string, truncated: boolean, entries: [string, string, string][]) =>
      override.set(`/repos/acme/shop/git/trees/${path}`, {
        ok: true,
        status: 200,
        data: { truncated, tree: entries.map(([name, type, sha]) => ({ path: name, type, sha })) },
      })
    tree('HEAD?recursive=1', true, [['a', 'tree', 'sha-a']])
    tree('HEAD', false, [
      ['a', 'tree', 'sha-a'],
      ['b', 'tree', 'sha-b'],
      ['vendored', 'commit', 'x'],
      ['top.md', 'blob', '1'],
    ])
    tree('sha-a?recursive=1', false, [['deep/one.ts', 'blob', '2']])
    tree('sha-b?recursive=1', false, [['two.ts', 'blob', '3']])
    expect(names((await loadTree(repo, root)).files)).toEqual(['top.md', 'a/deep/one.ts', 'b/two.ts'])
  })

  it('needs no token when the page gives the list', async () => {
    const { asked } = fakeGithub(undefined, { token: false })
    const tree = await loadTree(repo, root)
    expect(names(tree.files)).toEqual(Object.keys(SHOP))
    expect(tree.at).toBe('commit-main')
    expect(asked).toEqual([])
  })

  it('asks for a token when the page does not', async () => {
    fakeGithub(undefined, { token: false, page: false })
    await expect(loadTree(repo, root)).rejects.toBeInstanceOf(NeedsTokenError)
  })

  it('reads through the page what the token cannot see, and says why when that fails too', async () => {
    const hidden = { ok: false, status: 404, data: { message: 'Not Found' } }
    const seen = fakeGithub()
    seen.override.set('/repos', hidden)
    expect((await loadTree(repo, root)).files).toHaveLength(6)
    const unseen = fakeGithub(undefined, { page: false })
    unseen.override.set('/repos', hidden)
    await expect(loadTree(repo, root)).rejects.toMatchObject({ status: 404, message: '404: Not Found' })
  })
})

describe('readFile', () => {
  const at = (sizes: [string, number][] = [], commit = `commit-${Math.random()}`) => ({ at: commit, sizes: new Map(sizes) })
  const answer = (body: BodyInit) => {
    const fetch = vi.fn(async () => new Response(body))
    vi.stubGlobal('fetch', fetch)
    return fetch
  }

  it('splits text into lines and reads each file once', async () => {
    const fetch = answer('a\r\nb\n')
    const tree = at()
    expect(await readFile(repo, tree, 'a.txt')).toEqual({ kind: 'text', text: 'a\nb\n', lines: ['a', 'b'] })
    await readFile(repo, tree, 'a.txt')
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('tells a file that is not text, and never downloads a huge one', async () => {
    const fetch = answer(new Uint8Array([1, 0, 2]))
    expect(await readFile(repo, at(), 'a.bin')).toEqual({ kind: 'binary' })
    expect(await readFile(repo, at([['big.sql', 9_000_000]]), 'big.sql')).toEqual({ kind: 'large' })
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('tries again after a failure', async () => {
    installFailure()
    const tree = at()
    await expect(readFile(repo, tree, 'a.txt')).rejects.toThrow()
    answer('ok')
    expect(await readFile(repo, tree, 'a.txt')).toMatchObject({ lines: ['ok'] })
  })
  function installFailure() {
    fakeGithub(undefined, { token: false, page: false })
  }
})

describe('readMarkdown', () => {
  it('asks GitHub for the finished page once', async () => {
    const { asked } = fakeGithub()
    const tree = { at: 'commit-main' }
    expect(await readMarkdown({ owner: 'acme', repo: 'shop' }, tree, 'README.md')).toBe(README_HTML)
    await readMarkdown(repo, tree, 'README.md')
    expect(asked).toEqual(['/repos/acme/shop/contents/README.md?ref=commit-main'])
  })

  it('reads it through the page without a token, or when the token can’t see it', async () => {
    const first = fakeGithub({ next: SHOP }, { token: false })
    expect(await readMarkdown(repo, { at: 'commit-next' }, 'README.md')).toBe(README_HTML)
    expect(first.asked).toEqual([])
    const second = fakeGithub({ later: SHOP })
    second.override.set('/repos/acme/shop/contents', { ok: false, status: 404, data: { message: 'Not Found' } })
    expect(await readMarkdown(repo, { at: 'commit-later' }, 'README.md')).toBe(README_HTML)
    expect(second.fetched).toEqual(['/acme/shop/blob/commit-later/README.md'])
  })
})

describe('the rest', () => {
  it('searches for the exact words in this repository only', async () => {
    const { asked } = fakeGithub()
    expect(await searchCode(repo, 'say "coupon"')).toEqual({ paths: [], total: 0 })
    expect(asked[0]).toContain('"say  coupon" repo:acme/shop')
    fakeGithub(undefined, { token: false })
    await expect(searchCode(repo, 'coupon')).rejects.toBeInstanceOf(NeedsTokenError)
  })

  it('lists branches, and searches by the start of a name', async () => {
    fakeGithub({ main: SHOP, 'feat/a': SHOP, 'feat/b': SHOP })
    expect(await fetchBranches(repo)).toEqual({ names: ['main', 'feat/a', 'feat/b'], more: false })
    expect((await fetchBranches(repo, 'feat/')).names).toEqual(['feat/a', 'feat/b'])
  })

  it('links to a line on GitHub', () => {
    expect(codeUrl(repo, 'feat/a', 'my file.ts', 3)).toBe('https://github.com/acme/shop/blob/feat/a/my%20file.ts#L3')
  })

  it('runs a few tasks at a time and keeps the order', async () => {
    let running = 0
    let most = 0
    const results = await inBatches([3, 1, 2, 4], 2, async (n) => {
      most = Math.max(most, ++running)
      await new Promise((done) => setTimeout(done, n))
      running--
      return n * 2
    })
    expect(results).toEqual([6, 2, 4, 8])
    expect(most).toBe(2)
  })
})
