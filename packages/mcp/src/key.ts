import { createHmac, randomBytes } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

const VALID = /^[0-9a-f]{64}$/

/**
 * The key this computer's servers share. The extension keeps it from the first connection on, and after that talks only
 * to a server that can prove it holds the same key, so another program on the port gets nothing.
 */
export async function sharedKey(dir = join(homedir(), '.pr-sift')): Promise<string> {
  const path = join(dir, 'mcp-key')
  const read = async () => {
    const key = (await readFile(path, 'utf8')).trim()
    if (!VALID.test(key)) throw new Error(`${path} is not a PR Sift key. Delete it and start again.`)
    return key
  }
  await mkdir(dir, { recursive: true, mode: 0o700 })
  try {
    // Fails when the file is there, so two servers starting together end up with one key.
    const key = randomBytes(32).toString('hex')
    await writeFile(path, key, { flag: 'wx', mode: 0o600 })
    return key
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'EEXIST') return read()
    throw e
  }
}

export const proofOf = (key: string, nonce: string) => createHmac('sha256', key).update(nonce).digest('hex')
