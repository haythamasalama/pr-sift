import { describe, expect, it } from 'vitest'
import {
  codeFile,
  codeFromPath,
  excerpt,
  findMatches,
  findNames,
  folderPaths,
  foldersAbove,
  frontFile,
  matchingLines,
  splitRef,
  treeRows,
  wrapRanges,
} from '../src/codeBrowse'
import { buildTree, compactTree } from '../src/tree'

describe('codeFromPath', () => {
  it('reads the front page of a repository, a folder and a file', () => {
    expect(codeFromPath('/acme/shop')).toEqual({ owner: 'acme', repo: 'shop', kind: 'root', rest: '' })
    expect(codeFromPath('/acme/shop/')).toMatchObject({ kind: 'root' })
    expect(codeFromPath('/acme/shop/tree/main/src/')).toMatchObject({ kind: 'tree', rest: 'main/src' })
    expect(codeFromPath('/acme/shop/blob/feat/cart/src/my%20file.ts')).toMatchObject({ kind: 'blob', rest: 'feat/cart/src/my file.ts' })
  })

  it('is null on pages without code and on pages of GitHub itself', () => {
    for (const path of ['/', '/acme', '/acme/shop/issues', '/acme/shop/pull/3/files', '/settings/profile', '/orgs/acme', '/topics/vue'])
      expect(codeFromPath(path), path).toBeNull()
  })

  it('keeps an address it cannot decode as it is', () => {
    expect(codeFromPath('/acme/shop/blob/main/100%.md')?.rest).toBe('main/100%.md')
  })
})

describe('splitRef', () => {
  it('takes the longest branch name the address starts with', () => {
    expect(splitRef('feat/cart/src/a.ts', ['feat', 'feat/cart', 'feat/cart-2'])).toEqual({ ref: 'feat/cart', path: 'src/a.ts' })
    expect(splitRef('feat/cart', ['feat/cart'])).toEqual({ ref: 'feat/cart', path: '' })
  })

  it('takes the first part for a tag or a commit', () => {
    expect(splitRef('v1.2.0/src', ['main'])).toEqual({ ref: 'v1.2.0', path: 'src' })
  })
})

describe('the tree as rows', () => {
  const tree = compactTree(buildTree(['app/Cart/Cart.php', 'app/Http/Kernel.php', 'docs/api/v1.md', 'README.md'].map((f) => codeFile(f))))

  it('lists only what is inside open folders, folders first', () => {
    expect(treeRows(tree, new Set(['app'])).map((r) => [r.depth, r.kind, r.name])).toEqual([
      [0, 'folder', 'app'],
      [1, 'folder', 'Cart'],
      [1, 'folder', 'Http'],
      [0, 'folder', 'docs/api'],
      [0, 'file', 'README.md'],
    ])
  })

  it('names every folder, and the ones above a path', () => {
    expect(folderPaths(tree)).toEqual(['app', 'app/Cart', 'app/Http', 'docs/api'])
    expect(foldersAbove('app/Cart/Cart.php')).toEqual(['app', 'app/Cart'])
    expect(foldersAbove('README.md')).toEqual([])
  })
})

describe('frontFile', () => {
  const pick = (...names: string[]) => frontFile(names.map((n) => codeFile(n)))
  it('prefers the README, then a file at the top, then anything', () => {
    expect(pick('a/b.ts', 'package.json', 'readme.md')).toBe('readme.md')
    expect(pick('a/README.md', 'package.json')).toBe('package.json')
    expect(pick('a/b.ts')).toBe('a/b.ts')
    expect(pick()).toBeUndefined()
  })
})

describe('matches', () => {
  it('finds lines whatever the case', () => {
    expect(matchingLines(['use Coupon;', '', '  $coupon = null;'], 'COUPON')).toEqual([
      { line: 1, text: 'use Coupon;' },
      { line: 3, text: '  $coupon = null;' },
    ])
    expect(matchingLines(['a'], '')).toEqual([])
  })

  it('cuts a line in front of a match that sits far to the right', () => {
    expect(excerpt('    private ?Coupon $x;', 'coupon')).toEqual({ before: 'private ?', match: 'Coupon', after: ' $x;' })
    const far = excerpt('public static function couponExpired()', 'coupon')
    expect(far.before.startsWith('…')).toBe(true)
    expect(far.match).toBe('coupon')
  })

  const markMatches = (html: string, text: string, words: string) =>
    wrapRanges(
      html,
      findMatches([text], words).map(({ col }) => ({ from: col, to: col + words.length })),
      () => '<mark>',
      '</mark>',
    )

  it('marks matches in highlighted code, across colours and escaped characters', () => {
    expect(markMatches('<span class="k">use</span> Coupon', 'use Coupon', 'coupon')).toBe('<span class="k">use</span> <mark>Coupon</mark>')
    expect(markMatches('a<span>b</span>c', 'abc', 'abc')).toBe('<mark>a</mark><span><mark>b</mark></span><mark>c</mark>')
    expect(markMatches('x -&gt; y', 'x -> y', '-> y')).toBe('x <mark>-&gt; y</mark>')
    expect(markMatches('aXbX', 'aXbX', 'x')).toBe('a<mark>X</mark>b<mark>X</mark>')
    expect(markMatches('aaaa', 'aaaa', 'aa')).toBe('<mark>aa</mark><mark>aa</mark>')
  })

  it('leaves a line without a match alone, and never matches inside a tag', () => {
    expect(markMatches('<span class="hljs">a</span>', 'a', 'hljs')).toBe('<span class="hljs">a</span>')
  })
})

describe('findMatches', () => {
  it('gives every match its line and column', () => {
    expect(findMatches(['use Cart;', '', 'cart(cart)'], 'cart').map((m) => [m.line, m.col])).toEqual([
      [1, 4],
      [3, 0],
      [3, 5],
    ])
    expect(findMatches(['a'], '')).toEqual([])
  })
})

describe('findNames', () => {
  const find = (query: string) =>
    findNames(
      ['app/Cart/Tax.php', 'src/useCart.ts', 'src/cart/index.ts', 'docs/cart.md', 'README.md'].map((name) => codeFile(name)),
      query,
    ).map((f) => f.filename)

  it('puts names that start with the word first, then names that hold it, then folders', () => {
    expect(find('cart')).toEqual(['docs/cart.md', 'src/useCart.ts', 'app/Cart/Tax.php', 'src/cart/index.ts'])
  })

  it('wants every word somewhere in the path, and nothing for no words', () => {
    expect(find('index CART')).toEqual(['src/cart/index.ts'])
    expect(find('  ')).toEqual([])
  })
})
