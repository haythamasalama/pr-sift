#!/usr/bin/env node
// Native messaging host for PR Sift. Chrome starts it when the review opens the Claude panel; it runs the Claude Code
// that is installed and signed in on this computer, and never reads or stores its credentials.
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { chatArgs, decodeMessages, encodeMessage, readStatus, reduceLine } from './lib.mjs'

const CLAUDE = process.env.PR_SIFT_CLAUDE_BIN || 'claude'
// A quiet folder of its own, so no project instructions or settings from a repository leak into the answers.
const WORKDIR = process.env.PR_SIFT_CLAUDE_WORKDIR || join(homedir(), '.pr-sift', 'claude')
mkdirSync(WORKDIR, { recursive: true })

const running = new Map()
const send = (value) => process.stdout.write(encodeMessage(value))

function run(args, input) {
  return new Promise((resolve) => {
    const child = spawn(CLAUDE, args, { cwd: WORKDIR, stdio: ['pipe', 'pipe', 'pipe'] })
    let out = ''
    let err = ''
    child.stdout.on('data', (d) => (out += d))
    child.stderr.on('data', (d) => (err += d))
    child.on('error', (e) => resolve({ code: -1, out, err: String(e.message ?? e) }))
    child.on('close', (code) => resolve({ code, out, err }))
    child.stdin.end(input ?? '')
  })
}

async function status(id) {
  const version = await run(['--version'])
  if (version.code !== 0) return send({ id, kind: 'status', installed: false, loggedIn: false })
  const auth = await run(['auth', 'status'])
  send({ id, kind: 'status', installed: true, version: version.out.trim().split(' ')[0], ...readStatus(auth.out) })
}

// Signing in happens in Anthropic's own page in the browser; the host only starts Claude Code's login.
async function login(id) {
  const result = await run(['auth', 'login', '--claudeai'])
  send({ id, kind: 'login', ok: result.code === 0 })
}

function chat(id, msg) {
  const child = spawn(CLAUDE, chatArgs(msg), { cwd: WORKDIR, stdio: ['pipe', 'pipe', 'pipe'] })
  running.set(id, child)
  let line = ''
  let finished = false
  let err = ''
  child.stdout.setEncoding('utf8')
  child.stdout.on('data', (chunk) => {
    line += chunk
    let at
    while ((at = line.indexOf('\n')) !== -1) {
      for (const event of reduceLine(line.slice(0, at))) {
        if (event.kind === 'done') finished = true
        send({ id, ...event })
      }
      line = line.slice(at + 1)
    }
  })
  child.stderr.on('data', (d) => (err += d))
  const end = (error) => {
    running.delete(id)
    if (!finished) send({ id, kind: 'done', sessionId: '', isError: true, text: error || err.trim() || 'Claude Code stopped.' })
    finished = true
  }
  child.on('error', (e) => end(e.code === 'ENOENT' ? 'Claude Code is not installed.' : String(e.message ?? e)))
  child.on('close', (_code, signal) => end(signal ? 'Stopped.' : ''))
  child.stdin.end(String(msg.prompt ?? ''))
}

let buffer = Buffer.alloc(0)
process.stdin.on('data', (chunk) => {
  const { messages, rest } = decodeMessages(Buffer.concat([buffer, chunk]))
  buffer = rest
  for (const msg of messages) {
    if (!msg || typeof msg.id !== 'string') continue
    if (msg.type === 'status') void status(msg.id)
    else if (msg.type === 'login') void login(msg.id)
    else if (msg.type === 'chat') chat(msg.id, msg)
    else if (msg.type === 'cancel') running.get(msg.target)?.kill('SIGTERM')
  }
})
// Chrome closes stdin when the extension disconnects: stop whatever is still answering.
process.stdin.on('end', () => {
  for (const child of running.values()) child.kill('SIGTERM')
  process.exit(0)
})
