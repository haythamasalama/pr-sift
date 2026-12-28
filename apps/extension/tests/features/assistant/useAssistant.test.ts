import { effectScope, nextTick, shallowRef, type EffectScope } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { file } from '@pr-sift/core/testing'
import type { Note } from '@pr-sift/core'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAssistant } from '../../../src/features/assistant/useAssistant'
import { useViewed } from '../../../src/features/review/useViewed'
import { installChrome, type FakePort } from '../../helpers/chrome'

let scope: EffectScope
afterEach(() => scope.stop())

const PATCH = '@@ -10,3 +10,3 @@\n keep\n-old\n+new\n end'

async function setup({ enabled = true, ready = true } = {}) {
  const fake = installChrome()
  const files = shallowRef([
    file('a.ts', { hash: 'a1', patch: PATCH }),
    file('b.ts', { hash: 'b1', patch: PATCH }),
    file('c.ts', { hash: 'c1', patch: PATCH }),
  ])
  const on = shallowRef(enabled)
  const onlyFiles = shallowRef<ReadonlySet<string> | null>(null)
  const notes = shallowRef<Note[]>([])
  scope = effectScope()
  const { viewed, assistant } = scope.run(() => {
    const viewed = useViewed(shallowRef('acme/shop#7'))
    const assistant = useAssistant({
      ...viewed,
      enabled: on,
      pr: { owner: 'acme', repo: 'shop', number: 7 },
      ready: shallowRef(ready),
      files,
      info: shallowRef(null),
      headSha: shallowRef('abc'),
      pushWaiting: shallowRef(false),
      notes,
      addNote: async (note) => (notes.value = [...notes.value, { ...note, id: 'n', createdAt: 0 }]),
      onlyFiles,
      openMerge: (withoutAi) => (withoutAi ? '' : 'This branch has conflicts'),
      goToFile: vi.fn(async () => {}),
    })
    return { viewed, assistant }
  })!
  await flushPromises()
  const port = () => fake.chrome.runtime.connect.mock.results.at(-1)!.value as FakePort
  async function ask(method: string, params: unknown = {}) {
    port().receive({ id: '1', method, params })
    await flushPromises()
    return port().postMessage.mock.calls.at(-1)![0] as { result: never; error?: string }
  }
  return { fake, files, on, onlyFiles, notes, viewed, assistant, ask, port }
}

const pick = (...names: string[]) => names.map((name) => ({ name, hash: name[0] + '1' }))

describe('useAssistant', () => {
  it('opens no connection while the setting is off, and drops it when turned off', async () => {
    const t = await setup({ enabled: false })
    expect(t.fake.chrome.runtime.connect).not.toHaveBeenCalled()
    t.on.value = true
    await nextTick()
    expect(t.fake.chrome.runtime.connect).toHaveBeenCalledTimes(1)
    t.on.value = false
    await nextTick()
    expect(t.port().disconnect).toHaveBeenCalled()
  })

  it('marks many files at once and undoes only what it did', async () => {
    const t = await setup()
    await t.viewed.setViewed(t.files.value[0]!, true)
    const { result } = await t.ask('setViewed', {
      files: [...pick('a.ts', 'b.ts', 'c.ts'), { name: 'x.ts', hash: 'x' }],
      viewed: true,
      reason: 'paths',
    })
    expect(result).toEqual({ done: 2, already: 1, changed: ['x.ts'] })
    expect(t.assistant.result.value).toMatchObject({ kind: 'viewed', count: 2, reason: 'paths' })
    expect(t.files.value.every(t.viewed.isViewed)).toBe(true)

    // Unticked by hand in between, so undo leaves it to the person.
    await t.viewed.setViewed(t.files.value[1]!, false)
    expect((await t.ask('undo')).result).toEqual({ restored: 1 })
    expect(t.files.value.map(t.viewed.isViewed)).toEqual([true, false, false])
    expect((await t.ask('undo')).result).toEqual({ restored: 0 })
  })

  it('leaves a file alone when it changed after it was listed', async () => {
    const t = await setup()
    const { result } = await t.ask('setViewed', { files: [{ name: 'a.ts', hash: 'older' }], viewed: true })
    expect(result).toEqual({ done: 0, already: 0, changed: ['a.ts'] })
    expect(t.viewed.isViewed(t.files.value[0]!)).toBe(false)
  })

  it('narrows the list and shows everything again', async () => {
    const t = await setup()
    await t.ask('showOnly', { files: ['b.ts', 'gone.ts'] })
    expect([...t.onlyFiles.value!]).toEqual(['b.ts'])
    t.assistant.dismiss()
    expect(t.onlyFiles.value).toBeNull()
  })

  it('shows everything again when undone while the list is narrowed', async () => {
    const t = await setup()
    await t.ask('setViewed', { files: pick('a.ts'), viewed: true })
    t.assistant.toggleOnly()
    expect(t.assistant.showing.value).toBe(true)
    t.assistant.undo()
    expect(t.onlyFiles.value).toBeNull()
    expect(t.assistant.result.value).toBeNull()
  })

  it('puts notes on lines of the diff and names the ones that are not there', async () => {
    const t = await setup()
    const { result } = await t.ask('addNotes', {
      notes: [
        { file: 'a.ts', side: 'old', line: 11, text: 'Why?' },
        { file: 'a.ts', side: 'new', line: 99, text: 'Nowhere' },
      ],
    })
    expect(result).toEqual({ added: 1, failed: ['a.ts:99'] })
    expect(t.notes.value[0]).toMatchObject({ file: 'a.ts', side: 'old', line: 11, lineText: 'old', text: 'Why?' })
  })

  it('opens the merge window, or says why it cannot', async () => {
    const t = await setup()
    expect((await t.ask('openMerge', { withoutAi: true })).result).toEqual({ opened: true })
    expect((await t.ask('openMerge', { withoutAi: false })).result).toEqual({ opened: false, reason: 'This branch has conflicts' })
  })

  it('answers with an error before the review has loaded and for unknown requests', async () => {
    expect((await (await setup({ ready: false })).ask('snapshot')).error).toContain('not loaded yet')
    scope.stop()
    expect((await (await setup()).ask('merge')).error).toContain('does not know')
  })
})
