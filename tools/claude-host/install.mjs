#!/usr/bin/env node
// Installs the native messaging host for the current user, so the PR Sift extension can reach Claude Code.
// Usage: node install.mjs [--extension-id <id> ...] [--uninstall]
import { execFileSync } from 'node:child_process'
import { chmodSync, copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, platform } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { HOST_NAME } from './lib.mjs'

// The Chrome Web Store build and an unpacked build loaded from a fixed folder.
const DEFAULT_IDS = ['kdbgdnoafohnnojmoaaabdomgfigdhln']

const here = dirname(fileURLToPath(import.meta.url))
const home = homedir()
const target = join(home, '.pr-sift', 'claude-host')
const argv = process.argv.slice(2)
const ids = argv.flatMap((a, i) => (a === '--extension-id' && argv[i + 1] ? [argv[i + 1]] : []))
const uninstall = argv.includes('--uninstall')

function browserDirs() {
  if (platform() === 'darwin') {
    const base = join(home, 'Library', 'Application Support')
    return [
      'Google/Chrome',
      'Google/Chrome Beta',
      'Google/Chrome Canary',
      'Chromium',
      'BraveSoftware/Brave-Browser',
      'Microsoft Edge',
      'Arc/User Data',
    ].map((p) => join(base, p))
  }
  if (platform() === 'linux') {
    const base = join(home, '.config')
    return ['google-chrome', 'google-chrome-beta', 'chromium', 'BraveSoftware/Brave-Browser', 'microsoft-edge'].map((p) => join(base, p))
  }
  throw new Error('Only macOS and Linux are supported for now.')
}

function findClaude() {
  const shell = process.env.SHELL || '/bin/zsh'
  try {
    return execFileSync(shell, ['-lc', 'command -v claude'], { encoding: 'utf8' }).trim()
  } catch {
    return ''
  }
}

const dirs = browserDirs().filter(existsSync)
if (uninstall) {
  for (const dir of dirs) rmSync(join(dir, 'NativeMessagingHosts', `${HOST_NAME}.json`), { force: true })
  console.log('Removed the PR Sift host.')
  process.exit(0)
}

const claude = findClaude()
mkdirSync(target, { recursive: true })
for (const file of ['host.mjs', 'lib.mjs']) copyFileSync(join(here, file), join(target, file))
const launcher = join(target, 'pr-sift-host')
writeFileSync(
  launcher,
  [
    '#!/bin/sh',
    claude ? `export PR_SIFT_CLAUDE_BIN="${claude}"` : '',
    `export PATH="${claude ? dirname(claude) + ':' : ''}${dirname(process.execPath)}:$PATH"`,
    `exec "${process.execPath}" "${join(target, 'host.mjs')}" "$@"`,
    '',
  ]
    .filter((l) => l !== '')
    .join('\n') + '\n',
)
chmodSync(launcher, 0o755)

const manifest = {
  name: HOST_NAME,
  description: 'PR Sift: talk to Claude Code on this computer',
  path: launcher,
  type: 'stdio',
  allowed_origins: [...new Set([...DEFAULT_IDS, ...ids])].map((id) => `chrome-extension://${id}/`),
}
for (const dir of dirs) {
  const hosts = join(dir, 'NativeMessagingHosts')
  mkdirSync(hosts, { recursive: true })
  writeFileSync(join(hosts, `${HOST_NAME}.json`), JSON.stringify(manifest, null, 2) + '\n')
}
console.log(`Installed for ${dirs.length} browser(s). Claude Code: ${claude || 'not found on PATH'}`)
