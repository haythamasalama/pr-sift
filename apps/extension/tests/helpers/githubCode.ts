import { vi } from 'vitest'
import { installChrome } from './chrome'

export const SHOP: Record<string, string> = {
  'app/Cart/Cart.php': '<?php\nuse App\\Models\\Coupon;\nfinal class Cart\n{\n    private ?Coupon $coupon = null;\n}\n',
  'app/Models/Coupon.php': '<?php\nfinal class Coupon {}\n',
  'resources/js/useCart.ts': 'export const useCart = () => null\n',
  'tests/CartTest.php': '<?php\ntest("cart")\n',
  'README.md': '# Shop\n',
  'package-lock.json': '{}\n',
}

/** What GitHub makes of the README, in the shape its API answers with. */
export const README_HTML =
  '<div id="file" class="md"><article class="markdown-body"><div class="markdown-heading"><h1>Shop</h1>' +
  '<a class="anchor" href="#shop"></a></div><p>See <a href="app/Cart/Cart.php">the cart</a>.</p></article></div>'

type Branches = Record<string, Record<string, string>>
interface Message {
  type: string
  path?: string
}

const error = (status: number, message: string) => ({ ok: false, status, data: { message } })

/** A GitHub with one repository, acme/shop, answering the worker's API calls and the page's own requests. */
export function fakeGithub(
  branches: Branches = { main: SHOP },
  { token = true, page = true, first }: { token?: boolean; page?: boolean; first?: (message: { type: string }) => unknown } = {},
) {
  const asked: string[] = []
  const override = new Map<string, unknown>()
  const filesAt = (at: string) => branches[at === 'HEAD' ? 'main' : at.replace(/^commit-/, '')]
  const chrome = installChrome((message) => {
    const known = first?.(message)
    if (known !== undefined) return known
    const { type, path: full = '' } = message as Message
    if (type !== 'gh') return undefined
    const path = decodeURIComponent(full)
    asked.push(path)
    for (const [start, answer] of override) if (path.startsWith(start)) return answer
    const data = (value: unknown) => ({ ok: true, status: 200, data: value })
    if (path.startsWith('/search/code')) {
      const words = /"(.*)" repo:/.exec(path)![1]!.toLowerCase()
      const items = Object.keys(branches.main!)
        .filter((name) => branches.main![name]!.toLowerCase().includes(words))
        .map((name) => ({ path: name }))
      return data({ total_count: items.length, items })
    }
    if (path === '/repos/acme/shop') return data({ default_branch: 'main' })
    const rest = path.slice('/repos/acme/shop'.length)
    if (rest.startsWith('/commits')) return data([{ sha: 'commit-main' }])
    if (rest.startsWith('/branches')) return data(Object.keys(branches).map((name) => ({ name })))
    const refs = /^\/git\/matching-refs\/(heads|tags)\/(.*)$/.exec(rest)
    if (refs) {
      const names = refs[1] === 'heads' ? Object.keys(branches).filter((name) => name.startsWith(refs[2]!)) : []
      return data(names.map((name) => ({ ref: `refs/heads/${name}`, object: { sha: `commit-${name}` } })))
    }
    const file = /^\/contents\/(.*)\?ref=(.*)$/.exec(rest)
    if (file) return filesAt(file[2]!)?.[file[1]!] === undefined ? error(404, 'Not Found') : data(README_HTML)
    const files = filesAt(/^\/git\/trees\/([^?]*)/.exec(rest)?.[1] ?? '')
    if (!files) return error(404, 'Not Found')
    const tree = Object.entries(files).map(([name, text]) => ({ path: name, type: 'blob', sha: `sha-${name}`, size: text.length }))
    return data({ truncated: false, tree })
  })
  if (token) chrome.store.token = 't'
  const fetched: string[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string) => {
      const url = decodeURIComponent(String(input))
      fetched.push(url)
      const raw = /^\/acme\/shop\/raw\/([^/]*(?:\/[^/]+)*?)\/((?:app|resources|tests|public|README|package).*)$/.exec(url)
      const text = raw && filesAt(raw[1]!)?.[raw[2]!]
      if (typeof text === 'string') return new Response(text)
      if (!page) return new Response('', { status: 404 })
      if (url.includes('/tree-list/')) return Response.json({ paths: Object.keys(branches.main!) })
      if (url.includes('/blob/') && url.endsWith('.md'))
        return Response.json({ payload: { codeViewBlobLayoutRoute: { blob: { richText: README_HTML } } } })
      if (url.startsWith('/acme/shop'))
        return Response.json({ payload: { codeViewRepoRoute: { refInfo: { name: 'main', currentOid: 'commit-main' } } } })
      return new Response('', { status: 404 })
    }),
  )
  return { ...chrome, asked, fetched, override }
}
