import { beforeEach, describe, expect, it } from 'vitest'
import { createBackup, readBackup, restoreBackup } from '../../src/lib/backup'
import { installChrome } from '../helpers/chrome'

const note = (id: string, text = id, createdAt = 1) => ({ id, text, file: 'src/a.ts', side: 'new', line: 1, createdAt })
const NOTES = 'notes:acme/shop#1'
const VIEWED = 'viewed2:acme/shop#1'

let chromeMock: ReturnType<typeof installChrome>
beforeEach(() => {
  chromeMock = installChrome()
})

describe('backup', () => {
  it('holds notes, viewed files and settings, and never a secret', async () => {
    Object.assign(chromeMock.store, {
      token: 'ghp_secret',
      assistantKey: 'pairing-secret',
      settings: { theme: 'dark' },
      pullView: { group: 'author' },
      [NOTES]: [note('a')],
      [VIEWED]: { 'src/a.ts': 'h1', 'src/b.ts': 'h2' },
    })
    const { text, counts } = await createBackup()
    expect(text).not.toContain('secret')
    expect(counts).toEqual({ notes: 1, viewed: 2 })
    expect(Object.keys(readBackup(text)!).sort()).toEqual([NOTES, 'pullView', 'settings', VIEWED].sort())
  })

  it('puts everything back after the data was lost', async () => {
    const before = { settings: { theme: 'dark' }, [NOTES]: [note('a')], [VIEWED]: { 'src/a.ts': 'h1' } }
    Object.assign(chromeMock.store, before)
    const { text } = await createBackup()
    chromeMock = installChrome()
    await restoreBackup(readBackup(text)!)
    expect(chromeMock.store).toEqual(before)
  })

  it('keeps notes and marks made after the backup', async () => {
    Object.assign(chromeMock.store, { [NOTES]: [note('a', 'edited'), note('c', 'new', 3)], [VIEWED]: { 'src/a.ts': 'newer' } })
    await restoreBackup({ [NOTES]: [note('a', 'old'), note('b', 'lost', 2)], [VIEWED]: { 'src/a.ts': 'old', 'src/b.ts': 'h2' } })
    expect((chromeMock.store[NOTES] as { text: string }[]).map((n) => n.text)).toEqual(['edited', 'lost', 'new'])
    expect(chromeMock.store[VIEWED]).toEqual({ 'src/a.ts': 'newer', 'src/b.ts': 'h2' })
  })

  it.each([
    ['another file', '{"name":"shop"}'],
    ['a cut file', '{"app":"pr-sift","format":1,"data":{'],
    ['damaged notes', JSON.stringify({ app: 'pr-sift', format: 1, data: { [NOTES]: [{ id: 1 }] } })],
  ])('refuses %s', (_name, text) => expect(readBackup(text)).toBeNull())

  it('ignores a token someone put in the file', () => {
    expect(readBackup(JSON.stringify({ app: 'pr-sift', format: 1, data: { token: 'x', settings: {} } }))).toEqual({ settings: {} })
  })
})
