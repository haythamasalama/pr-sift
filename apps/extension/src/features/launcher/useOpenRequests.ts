import { onBeforeUnmount, onMounted } from 'vue'
import { OPEN_HASH } from '../../lib/links'

/** What a press on the toolbar icon did here. `open` means PR Sift was already on screen. */
export type OpenAnswer = 'opened' | 'open' | null

/** The toolbar icon asks the page to show PR Sift with a message, and a page it loads again with a hash. */
export function useOpenRequests(open: () => OpenAnswer) {
  const onMessage = (message: { type?: string }, sender: chrome.runtime.MessageSender, send: (answer: OpenAnswer) => void) => {
    if (sender.id === chrome.runtime.id && message.type === 'open') send(open())
  }

  onMounted(() => chrome.runtime.onMessage?.addListener(onMessage))
  onBeforeUnmount(() => {
    if (chrome.runtime?.id) chrome.runtime.onMessage?.removeListener(onMessage)
  })

  function takeHash() {
    if (location.hash !== OPEN_HASH || !open()) return
    history.replaceState(history.state, '', location.pathname + location.search)
  }

  return { takeHash }
}
