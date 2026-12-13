import { flushPromises } from '@vue/test-utils'
import { effectScope, shallowRef } from 'vue'
import { beforeEach, describe, expect, it } from 'vitest'
import { CLAUDE_CONTEXT_DEFAULTS } from '@pr-sift/core'
import { file, PR } from '@pr-sift/core/testing'
import { installChrome } from '../../helpers/chrome'
import { NOTE_QUESTION, PR_THREAD, noteThread, useClaude } from '../../../src/features/claude/useClaude'
import type { Note } from '../../../src/lib/types'

let fake: ReturnType<typeof installChrome>
beforeEach(() => {
  fake = installChrome()
})

const note: Note = { id: 'n1', file: 'src/a.ts', side: 'new', line: 1, lineText: 'a', quote: '', text: 'Odd', createdAt: 0 }

function setup(ready = true) {
  const scope = effectScope()
  const claude = scope.run(() =>
    useClaude(
      shallowRef('o/r#7'),
      async () => ({
        pr: PR,
        title: 'Fix',
        description: 'Body',
        notes: [note],
        files: [file('src/a.ts', { patch: '@@ -0,0 +1 @@\n+a' })],
        comments: [],
        meta: { author: 'alex', base: 'main', head: 'fix' },
      }),
      () => ({ model: 'claude-sonnet-5-5', effort: 'high', context: CLAUDE_CONTEXT_DEFAULTS, instructions: 'Be brief.' }),
    ),
  )!
  if (ready) claude.connection.value = 'ready'
  return { claude, port: () => fake.connections[0]! }
}

const lastSent = (port: () => { postMessage: { mock: { calls: unknown[][] } } }) =>
  port().postMessage.mock.calls.at(-1)![0] as Record<string, string>

describe('useClaude', () => {
  it('checks the connection through the host', async () => {
    const { claude, port } = setup(false)
    const checking = claude.check()
    const { id } = lastSent(port)
    port().emit({ id, kind: 'status', installed: true, loggedIn: false })
    await checking
    expect(claude.connection.value).toBe('signed-out')
  })

  it('sends the pull request first with its own instructions, streams the answer and keeps the session', async () => {
    const { claude, port } = setup()
    await claude.send(PR_THREAD, 'Is it safe?')
    const first = lastSent(port)
    expect(first).toMatchObject({ type: 'chat', model: 'claude-sonnet-5-5', effort: 'high' })
    expect(first.system).toContain('o/r#7, "Fix" by alex (fix into main)')
    expect(first.system).toContain('Be brief.')
    expect(first.prompt).toContain('# Pull request o/r#7: Fix')
    expect(first.prompt.endsWith('Is it safe?')).toBe(true)
    expect(claude.live.value[PR_THREAD]).toEqual({ text: '' })

    port().emit({ id: first.id, kind: 'session', sessionId: 's-1' })
    port().emit({ id: first.id, kind: 'text', text: 'Mostly' })
    expect(claude.live.value[PR_THREAD]).toEqual({ text: 'Mostly' })
    port().emit({ id: first.id, kind: 'done', sessionId: 's-1', isError: false, text: 'Mostly, yes.' })
    await flushPromises()
    expect(claude.live.value[PR_THREAD]).toBeUndefined()
    const thread = claude.threads.value[PR_THREAD]!
    expect(thread.sessionId).toBe('s-1')
    expect(thread.messages.map((m) => [m.role, m.text])).toEqual([
      ['you', 'Is it safe?'],
      ['claude', 'Mostly'],
    ])
    expect(fake.store['claude:o/r#7']).toEqual(claude.threads.value)

    await claude.send(PR_THREAD, 'And tests?')
    const second = lastSent(port)
    expect(second.sessionId).toBe('s-1')
    expect(second.prompt).toBe('And tests?')
  })

  it('discusses a note: opens its thread and sends the note with a first question', async () => {
    const { claude, port } = setup()
    await claude.discuss(note)
    expect(claude.opened.value.has(noteThread('n1'))).toBe(true)
    const sent = lastSent(port)
    expect(sent.prompt).toContain('Note: Odd')
    expect(sent.prompt.endsWith(NOTE_QUESTION)).toBe(true)
    expect(claude.threads.value[noteThread('n1')]!.messages[0]!.noteId).toBe('n1')
  })

  it('waits for the connection check before sending', async () => {
    const { claude, port } = setup(false)
    const sending = claude.send(PR_THREAD, 'Hi')
    expect(claude.live.value[PR_THREAD]).toEqual({ text: '' })
    const status = lastSent(port)
    expect(status.type).toBe('status')
    port().emit({ id: status.id, kind: 'status', installed: true, loggedIn: true })
    await sending
    expect(lastSent(port).type).toBe('chat')
  })

  it('marks an expired sign-in and keeps the error as a message', async () => {
    const { claude, port } = setup()
    await claude.send(PR_THREAD, 'Hi')
    const { id } = lastSent(port)
    port().emit({ id, kind: 'done', sessionId: '', isError: true, text: 'Failed to authenticate. Run claude auth login' })
    await flushPromises()
    expect(claude.connection.value).toBe('signed-out')
    expect(claude.threads.value[PR_THREAD]!.messages[1]!.problem).toBe('auth')
  })

  it('keeps what was written when stopped by hand', async () => {
    const { claude, port } = setup()
    await claude.send(PR_THREAD, 'Long one')
    const { id } = lastSent(port)
    port().emit({ id, kind: 'text', text: 'Part' })
    claude.stop(PR_THREAD)
    expect(lastSent(port)).toMatchObject({ type: 'cancel', target: id })
    port().emit({ id, kind: 'done', sessionId: '', isError: true, text: 'Stopped.' })
    await flushPromises()
    const last = claude.threads.value[PR_THREAD]!.messages.at(-1)!
    expect(last).toMatchObject({ role: 'claude', text: 'Part' })
    expect(last.problem).toBeUndefined()
  })

  it('starts again with the whole pull request when the session is gone', async () => {
    const { claude, port } = setup()
    claude.threads.value = { [PR_THREAD]: { sessionId: '39919f82-00bb-4429-986f-7707b3a9e6ec', messages: [] } }
    await claude.send(PR_THREAD, 'Again')
    const { id, prompt } = lastSent(port)
    expect(prompt).toBe('Again')
    port().emit({ id, kind: 'done', sessionId: '', isError: true, text: 'No conversation found with session ID' })
    const retry = lastSent(port)
    expect(retry.sessionId).toBeUndefined()
    expect(retry.prompt).toContain('# Pull request')
  })

  it('reports a missing host', async () => {
    const { claude, port } = setup(false)
    const checking = claude.check()
    port().emit({ kind: 'disconnected', error: 'Specified native messaging host not found.' })
    await checking
    expect(claude.connection.value).toBe('missing')
  })

  it('shows the exact prompt a new chat sends', async () => {
    const { claude } = setup()
    const { system, first } = await claude.prompt()
    expect(system).toContain('Be brief.')
    expect(first).toContain('## Changed files (1)')
  })
})
