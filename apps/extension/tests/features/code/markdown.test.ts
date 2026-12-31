import { describe, expect, it } from 'vitest'
import { codeFile } from '@pr-sift/core'
import { isMarkdown, markdownHtml, placeOf } from '../../../src/features/code/markdown'

const repo = { owner: 'acme', repo: 'shop' }
const files = ['README.md', 'docs/cart.md', 'docs/setup.md', 'app/Cart.php', 'public/logo.svg'].map((path) => codeFile(path))
const tree = { ref: 'feat/cart', at: 'abc123', files }
const show = (html: string, path = 'docs/cart.md', dark = false) => {
  const el = document.createElement('div')
  el.innerHTML = markdownHtml(`<div id="file"><article class="markdown-body">${html}</article></div>`, { repo, tree, path }, dark)
  return el
}
const href = (address: string, path?: string) => show(`<a href="${address}">x</a>`, path).querySelector('a')!.getAttribute('href')
const src = (address: string, path?: string) => show(`<img src="${address}">`, path).querySelector('img')!.getAttribute('src')

describe('markdownHtml', () => {
  it('points links where GitHub does', () => {
    const at = 'https://github.com/acme/shop/blob/feat/cart'
    expect(href('setup.md')).toBe(`${at}/docs/setup.md`)
    expect(href('../app/Cart.php#L3')).toBe(`${at}/app/Cart.php#L3`)
    expect(href('/README.md')).toBe(`${at}/README.md`)
    expect(href('/acme/shop/issues')).toBe('https://github.com/acme/shop/issues')
    expect(href('#coupons')).toBe(`${at}/docs/cart.md#coupons`)
    expect(href('https://laravel.com/docs')).toBe('https://laravel.com/docs')
    expect(href('javascript:alert(1)')).toBeNull()
  })

  it('reads pictures of the repository at the commit on screen', () => {
    expect(src('../public/logo.svg')).toBe('https://github.com/acme/shop/raw/abc123/public/logo.svg')
    expect(src('/public/logo.svg')).toBe('https://github.com/acme/shop/raw/abc123/public/logo.svg')
    expect(src('https://github.com/acme/shop/blob/main/public/logo.svg')).toBe('https://github.com/acme/shop/raw/main/public/logo.svg')
    expect(src('https://camo.githubusercontent.com/x')).toBe('https://camo.githubusercontent.com/x')
  })

  it('takes the picture made for the mode on screen', () => {
    const html = '<picture><source media="(prefers-color-scheme: dark)" srcset="dark.png 2x"><img src="light.png"></picture>'
    const picture = (dark: boolean) => show(html, 'README.md', dark).querySelector('img')!.getAttribute('src')
    expect(picture(false)).toMatch(/\/light\.png$/)
    expect(picture(true)).toMatch(/\/dark\.png$/)
  })

  it('names headings, and drops what could run', () => {
    const el = show(
      '<div class="markdown-heading"><h2>Set up</h2><a class="anchor" href="#set-up"></a></div><p onclick="x()">Hi</p><script>x()</script>',
    )
    expect(el.querySelector('[data-heading="set-up"]')!.textContent).toBe('Set up')
    expect(el.innerHTML).not.toMatch(/onclick|script/)
  })
})

describe('placeOf', () => {
  const at = 'https://github.com/acme/shop/blob/feat/cart'
  const place = (address: string) => placeOf(address, { repo, tree })

  it('opens files, lines, headings and folders of this branch here', () => {
    expect(place(`${at}/docs/setup.md`)).toEqual({ kind: 'file', path: 'docs/setup.md' })
    expect(place(`${at}/app/Cart.php#L3-L9`)).toEqual({ kind: 'file', path: 'app/Cart.php', line: 3 })
    expect(place(`${at}/docs/setup.md#on-a-mac`)).toEqual({ kind: 'file', path: 'docs/setup.md', heading: 'on-a-mac' })
    expect(place('https://github.com/Acme/Shop/tree/feat/cart/docs/')).toEqual({ kind: 'folder', path: 'docs' })
    expect(place('https://github.com/acme/shop/tree/feat/cart')).toEqual({ kind: 'folder', path: '' })
  })

  it('leaves everything else to the browser', () => {
    expect(place(`${at}/gone.md`)).toBeNull()
    expect(place('https://github.com/acme/shop/blob/main/README.md')).toBeNull()
    expect(place('https://github.com/acme/shop/issues')).toBeNull()
    expect(place('https://github.com/acme/other/blob/feat/cart/README.md')).toBeNull()
    expect(place('https://example.com/acme/shop/blob/feat/cart/README.md')).toBeNull()
  })
})

it('knows Markdown by its ending', () => {
  expect(['README.md', 'a.MARKDOWN', 'b.mkd'].every(isMarkdown)).toBe(true)
  expect(['a.mdx', 'md', 'readme.txt'].some(isMarkdown)).toBe(false)
})
