import { inject, onScopeDispose, shallowRef, watch, type InjectionKey, type Ref } from 'vue'
import {
  buildClaudeContext,
  buildClaudeSystem,
  claudeMessage,
  classifyClaudeError,
  type ClaudeContextInput,
  type ClaudeContextOptions,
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

export interface ClaudeChoices {
  model: string
  effort: string
  context: ClaudeContextOptions
  instructions: string
}

export interface ClaudePrompt {
  system: string
  first: string
}

export interface ClaudeContext {
  threads: Ref<Record<string, ClaudeThread>>
  live: Ref<Record<string, Live>>
  connection: Ref<Connection>
  /** Note threads to show open, such as one just started from the note editor. */
  opened: Ref<ReadonlySet<string>>
  check: () => Promise<void>
  signIn: () => Promise<void>
  send: (thread: string, question: string, about?: Note) => Promise<void>
  discuss: (note: Note, question?: string) => Promise<void>
  stop: (thread: string) => void
  clear: (thread: string) => Promise<void>
  /** Exactly what the next new conversation sends. */
  prompt: () => Promise<ClaudePrompt>
}

export const claudeKey: InjectionKey<ClaudeContext> = Symbol('claude')

export function useClaudeContext(): ClaudeContext | null {
  return inject(claudeKey, null)
}

export const NOTE_QUESTION = 'What do you think about this note? Is the concern real, and what would you change?'

const SESSION_GONE = /no conversation found|session.*not found/i

export function useClaude(
  key: Ref<string>,
  context: (options: ClaudeContextOptions) => Promise<ClaudeContextInput>,
  choices: () => ClaudeChoices,
): ClaudeContext {
  const client = new ClaudeClient()
  const threads = shallowRef<Record<string, ClaudeThread>>({})
  const live = shallowRef<Record<string, Live>>({})
  const connection = shallowRef<Connection>('checking')
  const opened = shallowRef<ReadonlySet<string>>(new Set())
  const stops = new Map<string, () => void>()
  const stopped = new Set<string>()
  let checking: Promise<void> | null = null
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

  function addMessage(name: string, message: Omit<ClaudeMessage, 'id' | 'at'>, sessionId?: string) {
    const thread = threads.value[name] ?? { sessionId: '', messages: [] }
    setThread(name, {
      sessionId: sessionId ?? thread.sessionId,
      messages: [...thread.messages, { ...message, id: crypto.randomUUID(), at: Date.now() }],
    })
  }

  function setLive(name: string, value: Live | null) {
    const next = { ...live.value }
    if (value) next[name] = value
    else delete next[name]
    live.value = next
  }

  function check() {
    checking ??= (async () => {
      connection.value = 'checking'
      const status = await client.status()
      if (status.kind === 'disconnected' || !status.installed) connection.value = 'missing'
      else connection.value = status.loggedIn ? 'ready' : 'signed-out'
    })().finally(() => (checking = null))
    return checking
  }

  async function signIn() {
    connection.value = 'signing-in'
    await client.login()
    await check()
  }

  async function prompt(): Promise<ClaudePrompt> {
    const { context: options, instructions } = choices()
    const input = await context(options)
    return { system: buildClaudeSystem(input, instructions), first: buildClaudeContext(input, options) }
  }

  function ask(name: string, text: string, system: string, sessionId: string, retry: () => void) {
    setLive(name, { text: '' })
    let answer = ''
    const { model, effort } = choices()
    stops.set(
      name,
      client.ask(
        { prompt: text, system, sessionId: sessionId || undefined, model: model || undefined, effort: effort || undefined },
        (event) => {
          if (event.kind === 'text') {
            answer += event.text
            setLive(name, { text: answer })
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
            if (answer) addMessage(name, { role: 'claude', text: answer }, sessionId)
            return
          }
          const failed = event.kind === 'disconnected' || event.isError
          const result = event.kind === 'done' ? event.text || answer : event.error
          if (failed && sessionId && SESSION_GONE.test(result)) return retry()
          const problem = failed ? classifyClaudeError(result) : undefined
          if (problem === 'missing') connection.value = 'missing'
          if (problem === 'auth') connection.value = 'signed-out'
          addMessage(
            name,
            { role: 'claude', text: failed && !answer ? result : answer || result, problem },
            (event.kind === 'done' && event.sessionId) || sessionId,
          )
        },
      ),
    )
  }

  async function send(name: string, question: string, about?: Note) {
    if (!question.trim() || stops.has(name) || live.value[name]) return
    const thread = threads.value[name] ?? { sessionId: '', messages: [] }
    addMessage(name, { role: 'you', text: question.trim(), noteId: about?.id })
    // Show the skeleton at once, while the connection check and the pull request's files load.
    setLive(name, { text: '' })
    if (connection.value !== 'ready') await check()
    if (connection.value !== 'ready') {
      setLive(name, null)
      addMessage(name, { role: 'claude', text: '', problem: connection.value === 'missing' ? 'missing' : 'auth' })
      return
    }
    const { context: options, instructions } = choices()
    const input = await context(options)
    const system = buildClaudeSystem(input, instructions)
    const fresh = () => claudeMessage(question, { context: buildClaudeContext(input, options), about, files: input.files })
    const first = thread.sessionId ? claudeMessage(question, { about, files: input.files }) : fresh()
    // A session Claude Code no longer has starts again with the whole pull request.
    ask(name, first, system, thread.sessionId, () => ask(name, fresh(), system, '', () => undefined))
  }

  async function discuss(note: Note, question = NOTE_QUESTION) {
    const name = noteThread(note.id)
    opened.value = new Set([...opened.value, name])
    const started = Boolean(threads.value[name]?.messages.length)
    await send(name, question, started ? undefined : note)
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

  return { threads, live, connection, opened, check, signIn, send, discuss, stop, clear, prompt }
}
