import { flushPromises } from '@vue/test-utils'
import { effectScope, shallowRef } from 'vue'
import { beforeEach, describe, expect, it } from 'vitest'
import { file, PR } from '@pr-sift/core/testing'
import { installChrome } from '../../helpers/chrome'
import { PR_THREAD, noteThread, useClaude } from '../../../src/features/claude/useClaude'
import type { Note } from '../../../src/lib/types'

let fake: ReturnType<typeof installChrome>
beforeEach(() => {
  fake = installChrome()
})

const note: Note = { id: 'n1', file: 'src/a.ts', side: 'new', line: 1, lineText: 'a', quote: '', text: 'Odd', createdAt: 0 }

function setup() {
  const scope = effectScope()
  const claude = scope.run(() =>
    useClaude(
      shallowRef('o/r#7'),
      () => ({
        pr: PR,
        title: 'Fix',
        description: 'Body',
        notes: [note],
        files: [file('src/a.ts', { patch: '@@ -0,0 +1 @@\n+a' })],
        comments: [],
      }),
      shallowRef('sonnet'),
    ),
  )!
  return { claude, port: () => fake.connections[0]! }
}

const lastSent = (port: ReturnType<typeof setup>['port']) => port().postMessage.mock.calls.at(-1)![0] as Record<string, string>

describe('useClaude', () => {
  it('checks the connection through the host', async () => {
    const { claude, port } = setup()
    const checking = claude.check()
    const { id } = lastSent(port)
    port().emit({ id, kind: 'status', installed: true, loggedIn: false })
    await checking
    expect(claude.connection.value).toBe('signed-out')
  })

  it('sends the pull request first, streams the answer and keeps the session', async () => {
    const { claude, port } = setup()
    claude.send(PR_THREAD, 'Is it safe?')
    const first = lastSent(port)
    expect(first.type).toBe('chat')
    expect(first.model).toBe('sonnet')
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

    claude.send(PR_THREAD, 'And tests?')
    const second = lastSent(port)
    expect(second.sessionId).toBe('s-1')
    expect(second.prompt).toBe('And tests?')
  })

  it('sends the note with the first question of its thread', () => {
    const { claude, port } = setup()
    claude.send(noteThread('n1'), 'Why?', note)
    expect(lastSent(port).prompt).toContain('Note: Odd')
    expect(claude.threads.value[noteThread('n1')]!.messages[0]!.noteId).toBe('n1')
  })

  it('marks an expired sign-in and keeps the error as a message', async () => {
    const { claude, port } = setup()
    claude.connection.value = 'ready'
    claude.send(PR_THREAD, 'Hi')
    const { id } = lastSent(port)
    port().emit({ id, kind: 'done', sessionId: '', isError: true, text: 'Failed to authenticate. Run claude auth login' })
    await flushPromises()
    expect(claude.connection.value).toBe('signed-out')
    expect(claude.threads.value[PR_THREAD]!.messages[1]!.problem).toBe('auth')
  })

  it('keeps what was written when stopped by hand', async () => {
    const { claude, port } = setup()
    claude.send(PR_THREAD, 'Long one')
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

  it('starts again with the whole pull request when the session is gone', () => {
    const { claude, port } = setup()
    claude.threads.value = { [PR_THREAD]: { sessionId: '39919f82-00bb-4429-986f-7707b3a9e6ec', messages: [] } }
    claude.send(PR_THREAD, 'Again')
    const { id, prompt } = lastSent(port)
    expect(prompt).toBe('Again')
    port().emit({ id, kind: 'done', sessionId: '', isError: true, text: 'No conversation found with session ID' })
    const retry = lastSent(port)
    expect(retry.sessionId).toBeUndefined()
    expect(retry.prompt).toContain('# Pull request')
  })

  it('reports a missing host', async () => {
    const { claude, port } = setup()
    const checking = claude.check()
    port().emit({ kind: 'disconnected', error: 'Specified native messaging host not found.' })
    await checking
    expect(claude.connection.value).toBe('missing')
  })
})
