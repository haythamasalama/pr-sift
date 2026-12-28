import { createHmac } from 'node:crypto'
import { mkdtemp, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { McpServer } from '@modelcontextprotocol/server'
import type { BridgeFile, BridgeSnapshot, ServerMessage } from '@pr-sift/core'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { WebSocket } from 'ws'
import { sharedKey } from '../src/key'
import { fromExtension, openLink, type Link } from '../src/link'
import { registerTools } from '../src/tools'

const KEY = 'k'.repeat(64)
const ORIGIN = 'chrome-extension://abcdefghijklmnop'

const MOVED = '@@ -1,3 +1,3 @@\n <?php\n-use App\\Order;\n+use Domain\\Order;\n class A {}'
const REAL = '@@ -1,2 +1,2 @@\n-a(1)\n+a(2)\n b()'
const make = (filename: string): BridgeFile => ({
  filename,
  status: 'modified',
  additions: 1,
  deletions: 1,
  hash: 'h-' + filename,
  blob_url: '',
  hasPatch: true,
  viewed: false,
  changedSinceViewed: false,
})

type Call = (args?: Record<string, unknown>) => Promise<{ content: { text: string }[]; isError?: boolean }>

let link: Link
let tools: Map<string, Call>
const sockets: WebSocket[] = []

/** Plays the extension: pairs, says a review is open and answers from `answers`. */
async function connect(number = 7, seenAt = 1) {
  const asked: { method: string; params: Record<string, unknown> }[] = []
  const files = [make('app/A.php'), make('app/B.php'), make('js/c.ts')]
  const snapshot: BridgeSnapshot = {
    pr: { owner: 'acme', repo: 'shop', number },
    info: { title: `Pull ${number}`, author: 'octocat' },
    headSha: 'abc',
    files,
    notes: [],
    pushWaiting: false,
  }
  const answers: Record<string, (params: never) => unknown> = {
    snapshot: () => snapshot,
    patches: ({ files }: { files: string[] }) => Object.fromEntries(files.map((f) => [f, f.endsWith('.php') ? MOVED : REAL])),
    setViewed: ({ files }: { files: unknown[] }) => ({ done: files.length, already: 0, changed: [] }),
  }
  const socket = new WebSocket(`ws://127.0.0.1:${link.port}`, { origin: ORIGIN })
  sockets.push(socket)
  const hello = await new Promise<Extract<ServerMessage, { type: 'hello' }>>((resolve, reject) => {
    socket.on('error', reject)
    socket.on('open', () => socket.send(JSON.stringify({ type: 'hello', version: 1, nonce: 'n1', paired: false })))
    socket.on('message', (data) => {
      const message = JSON.parse(String(data)) as ServerMessage
      if (message.type === 'hello') resolve(message)
      if (message.type !== 'request') return
      asked.push(message as never)
      socket.send(JSON.stringify({ type: 'answer', id: message.id, result: answers[message.method]!(message.params as never) }))
    })
  })
  socket.send(JSON.stringify({ type: 'reviews', reviews: [{ id: 'r', pr: snapshot.pr, title: `Pull ${number}`, seenAt }] }))
  return { hello, asked, socket }
}

const text = async (name: string, args: Record<string, unknown> = {}) => (await tools.get(name)!(args)).content[0]!.text

beforeEach(async () => {
  link = await openLink({ key: KEY, ports: [0], waitMs: 300 })
  tools = new Map()
  registerTools({ registerTool: (name: string, _: unknown, run: Call) => tools.set(name, run) } as unknown as McpServer, link)
})
afterEach(() => {
  for (const socket of sockets.splice(0)) socket.terminate()
  link.close()
})

describe('link', () => {
  it('lets in browser extensions only', async () => {
    const from = (origin?: string, host = '127.0.0.1:47821') => fromExtension({ headers: { origin, host } })
    expect(from(ORIGIN)).toBe(true)
    expect(from('https://evil.example')).toBe(false)
    expect(from(undefined)).toBe(false)
    expect(from(ORIGIN, 'evil.example:47821')).toBe(false)
    const page = new WebSocket(`ws://127.0.0.1:${link.port}`, { origin: 'https://evil.example' })
    await expect(new Promise((resolve, reject) => page.on('open', resolve).on('error', reject))).rejects.toThrow('401')
  })

  it('proves it holds the key', async () => {
    const { hello } = await connect()
    expect(hello).toMatchObject({ key: KEY, proof: createHmac('sha256', KEY).update('n1').digest('hex') })
  })

  it('says what to do when no review is open', async () => {
    const answer = await tools.get('pr_overview')!({})
    expect(answer.isError).toBe(true)
    expect(answer.content[0]!.text).toContain('Connect an assistant')
  })

  it('takes the next port when one is in use', async () => {
    const other = await openLink({ key: KEY, ports: [link.port, 0] })
    expect(other.port).not.toBe(link.port)
    other.close()
  })

  it('answers about the review in front, or the one named', async () => {
    await connect(7, 1)
    await connect(8, 2)
    await expect.poll(() => link.reviews().then((r) => r.length)).toBe(2)
    expect(await text('pr_overview')).toContain('acme/shop#8')
    for (const pr of ['#7', '7', 'acme/shop#7', 'https://github.com/acme/shop/pull/7/files']) {
      expect(await text('pr_overview', { pr })).toContain('acme/shop#7')
    }
    expect(await text('pr_overview', { pr: '#9' })).toContain('not open in PR Sift')
  })
})

describe('tools', () => {
  const listing = { sort: 'path', limit: 60, offset: 0 }

  it('finds the files where only a path moved and marks exactly those', async () => {
    const { asked } = await connect()
    const list = await text('list_files', { ...listing, change: ['import_paths'] })
    expect(list).toContain('2 files of 3 match')
    expect(list).toContain('App\\Order → Domain\\Order (2×)')
    const selection = /Selection (s\d+)/.exec(list)![1]
    expect(await text('mark_viewed', { selection, viewed: true })).toContain('2 files marked viewed')
    expect(asked.at(-1)).toMatchObject({
      method: 'setViewed',
      params: { files: [{ name: 'app/A.php', hash: 'h-app/A.php' }, { name: 'app/B.php' }], viewed: true },
    })
  })

  it('counts each mechanical file once', async () => {
    await connect()
    expect(await text('pr_overview')).toContain('2 files in all, 1 file with other changes')
  })

  it('asks for each patch once', async () => {
    const { asked } = await connect()
    await text('pr_overview')
    await text('what_to_watch')
    expect(asked.filter((a) => a.method === 'patches')).toHaveLength(1)
  })

  it('marks nothing without a selection it made', async () => {
    const { asked } = await connect()
    expect((await tools.get('mark_viewed')!({ selection: 's99', viewed: true })).isError).toBe(true)
    expect((await tools.get('mark_viewed')!({ viewed: true })).isError).toBe(true)
    expect(asked.some((a) => a.method === 'setViewed')).toBe(false)
  })

  it('reads and searches changes with line numbers', async () => {
    await connect()
    expect(await text('read_diff', { files: ['js/c.ts'], from: 0 })).toContain('          1 +a(2)')
    expect(await text('search_changes', { pattern: 'a\\(', side: 'added', limit: 9 })).toContain('js/c.ts:1 + a(2)')
  })
})

describe('sharedKey', () => {
  it('makes one key for servers that start together, readable by the person only', async () => {
    const dir = join(await mkdtemp(join(tmpdir(), 'pr-sift-')), 'keys')
    const [a, b] = [await sharedKey(dir), await sharedKey(dir)]
    expect(a).toBe(b)
    expect((await stat(join(dir, 'mcp-key'))).mode & 0o077).toBe(0)
  })
})
