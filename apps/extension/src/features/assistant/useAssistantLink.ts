import { onScopeDispose, watch, type Ref } from 'vue'
import type { BridgeMethod, BridgeMethods, PrRef } from '@pr-sift/core'
import { REVIEW_PORT, type ReviewMessage, type ReviewRequest } from '../../lib/assistantLink'
import { alive } from '../../lib/extension'

export type AssistantHandlers = {
  [M in BridgeMethod]: (params: BridgeMethods[M]['params']) => BridgeMethods[M]['result'] | Promise<BridgeMethods[M]['result']>
}

const RECONNECT_MS = 1000

/** Answers an assistant's questions about this review, only while the person has that turned on. */
export function useAssistantLink(options: { enabled: Ref<boolean>; pr: PrRef; title: Ref<string>; handlers: AssistantHandlers }) {
  const { enabled, pr, title, handlers } = options
  let port: chrome.runtime.Port | null = null
  let timer = 0

  const post = (message: ReviewMessage) => {
    try {
      port?.postMessage(message)
    } catch {
      port = null
    }
  }
  const inFront = () => document.visibilityState === 'visible'
  const announce = () => post({ type: 'open', pr, title: title.value, seen: inFront() })

  async function answer({ id, method, params }: ReviewRequest) {
    try {
      if (!Object.hasOwn(handlers, method)) throw new Error(`This version of PR Sift does not know "${method}". Update the extension.`)
      const run = handlers[method as BridgeMethod] as (params: unknown) => unknown
      post({ type: 'answer', id, result: await run(params) })
    } catch (e) {
      post({ type: 'answer', id, error: e instanceof Error ? e.message : String(e) })
    }
  }

  function connect() {
    window.clearTimeout(timer)
    if (port || !enabled.value || !alive()) return
    const opened = chrome.runtime.connect({ name: REVIEW_PORT })
    port = opened
    opened.onMessage.addListener((request: ReviewRequest) => void answer(request))
    opened.onDisconnect.addListener(() => {
      if (port !== opened) return
      port = null
      timer = window.setTimeout(connect, RECONNECT_MS)
    })
    announce()
  }

  function disconnect() {
    window.clearTimeout(timer)
    const open = port
    port = null
    open?.disconnect()
  }

  const onSeen = () => {
    if (!inFront() || !enabled.value) return
    if (port) announce()
    else connect()
  }

  watch(enabled, (on) => (on ? connect() : disconnect()), { immediate: true })
  watch(title, announce)
  window.addEventListener('focus', onSeen)
  document.addEventListener('visibilitychange', onSeen)
  onScopeDispose(() => {
    window.removeEventListener('focus', onSeen)
    document.removeEventListener('visibilitychange', onSeen)
    disconnect()
  })
}
