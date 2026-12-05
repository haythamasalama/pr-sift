import { inject, onScopeDispose, shallowRef, watch, type InjectionKey, type Ref } from 'vue'
import {
  buildClaudeContext,
  claudeMessage,
  classifyClaudeError,
  CLAUDE_SYSTEM,
  type ClaudeContextInput,
  type ClaudeProblem,
} from '@pr-sift/core'
import { onStorageKey, storageGet, storageSet } from '../../lib/extension'
import type { Note } from '../../lib/types'
import { ClaudeClient } from './client'

export interface ClaudeMessage {
  id: string
  role: 'you' | 'claude'
  text: string
  at: number
  /** The note a question was asked about, shown above it. */
  noteId?: string
  problem?: ClaudeProblem
}

export interface ClaudeThread {
  sessionId: string
  messages: ClaudeMessage[]
}

/** The whole pull request is one thread; each note can have its own. */
export const PR_THREAD = 'pr'
export const noteThread = (id: string) => `note:${id}`

export type Connection = 'checking' | 'ready' | 'missing' | 'signed-out' | 'signing-in'

export interface Live {
  text: string
}

export interface ClaudeContext {
  threads: Ref<Record<string, ClaudeThread>>
  live: Ref<Record<string, Live>>
  connection: Ref<Connection>
  check: () => Promise<void>
  signIn: () => Promise<void>
  send: (thread: string, question: string, about?: Note) => void
  stop: (thread: string) => void
  clear: (thread: string) => Promise<void>
}

export const claudeKey: InjectionKey<ClaudeContext> = Symbol('claude')

export function useClaudeContext(): ClaudeContext | null {
  return inject(claudeKey, null)
}

const SESSION_GONE = /no conversation found|session.*not found/i

export function useClaude(key: Ref<string>, context: () => ClaudeContextInput, model: Ref<string>): ClaudeContext {
  const client = new ClaudeClient()
  const threads = shallowRef<Record<string, ClaudeThread>>({})
  const live = shallowRef<Record<string, Live>>({})
  const connection = shallowRef<Connection>('checking')
  const stops = new Map<string, () => void>()
  const stopped = new Set<string>()
  let stopListening = () => {}

  const storageKey = () => 'claude:' + key.value
  // A question asked before the stored threads arrive must not be wiped by them.
  let touched = false
  watch(
    key,
    async () => {
      touched = false
      stopListening()
      stopListening = onStorageKey<Record<string, ClaudeThread>>(storageKey(), (value) => (threads.value = value ?? {}))
      const stored = (await storageGet<Record<string, ClaudeThread>>(storageKey())) ?? {}
      if (!touched) threads.value = stored
    },
    { immediate: true },
  )
  onScopeDispose(() => {
    stopListening()
    client.close()
  })

  function setThread(name: string, thread: ClaudeThread | null) {
    touched = true
    const next = { ...threads.value }
    if (thread) next[name] = thread
    else delete next[name]
    threads.value = next
    void storageSet({ [storageKey()]: next })
  }

  function setLive(name: string, value: Live | null) {
    const next = { ...live.value }
    if (value) next[name] = value
    else delete next[name]
    live.value = next
  }

  async function check() {
    connection.value = 'checking'
    const status = await client.status()
    if (status.kind === 'disconnected' || !status.installed) connection.value = 'missing'
    else connection.value = status.loggedIn ? 'ready' : 'signed-out'
  }

  async function signIn() {
    connection.value = 'signing-in'
    await client.login()
    await check()
  }

  function ask(name: string, prompt: string, sessionId: string, retry: () => void) {
    setLive(name, { text: '' })
    let text = ''
    stops.set(
      name,
      client.ask({ prompt, system: CLAUDE_SYSTEM, sessionId: sessionId || undefined, model: model.value || undefined }, (event) => {
        if (event.kind === 'text') {
          text += event.text
          setLive(name, { text })
          return
        }
        if (event.kind === 'session' && !sessionId) {
          sessionId = event.sessionId
          return
        }
        if (event.kind !== 'done' && event.kind !== 'disconnected') return
        stops.delete(name)
        setLive(name, null)
        if (stopped.delete(name)) {
          // Stopped by hand: keep what was written so far, without an error.
          const thread = threads.value[name] ?? { sessionId: '', messages: [] }
          if (text)
            setThread(name, {
              sessionId,
              messages: [...thread.messages, { id: crypto.randomUUID(), role: 'claude', text, at: Date.now() }],
            })
          return
        }
        const failed = event.kind === 'disconnected' || event.isError
        const answer = event.kind === 'done' ? event.text || text : event.error
        if (failed && sessionId && SESSION_GONE.test(answer)) return retry()
        const problem = failed ? classifyClaudeError(answer) : undefined
        if (problem === 'missing') connection.value = 'missing'
        if (problem === 'auth') connection.value = 'signed-out'
        const thread = threads.value[name] ?? { sessionId: '', messages: [] }
        setThread(name, {
          sessionId: (event.kind === 'done' && event.sessionId) || sessionId,
          messages: [
            ...thread.messages,
            { id: crypto.randomUUID(), role: 'claude', text: failed && !text ? answer : text || answer, at: Date.now(), problem },
          ],
        })
      }),
    )
  }

  function send(name: string, question: string, about?: Note) {
    if (!question.trim() || stops.has(name)) return
    const thread = threads.value[name] ?? { sessionId: '', messages: [] }
    setThread(name, {
      ...thread,
      messages: [...thread.messages, { id: crypto.randomUUID(), role: 'you', text: question.trim(), at: Date.now(), noteId: about?.id }],
    })
    const input = context()
    const fresh = () => claudeMessage(question, { context: buildClaudeContext(input), about, files: input.files })
    const prompt = thread.sessionId ? claudeMessage(question, { about, files: input.files }) : fresh()
    // A session Claude Code no longer has starts again with the whole pull request.
    ask(name, prompt, thread.sessionId, () => ask(name, fresh(), '', () => undefined))
  }

  function stop(name: string) {
    const cancel = stops.get(name)
    if (!cancel) return
    stopped.add(name)
    cancel()
  }

  async function clear(name: string) {
    stop(name)
    setThread(name, null)
  }

  return { threads, live, connection, check, signIn, send, stop, clear }
}
