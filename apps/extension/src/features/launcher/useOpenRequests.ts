import { onBeforeUnmount, onMounted } from 'vue'
import { OPEN_HASH } from '../../lib/links'

/** The toolbar menu asks an open tab to show PR Sift with a message, and a page it opens itself with a hash. */
export function useOpenRequests(open: () => boolean) {
  const onMessage = (message: { type?: string }, sender: chrome.runtime.MessageSender, send: (answer: boolean) => void) => {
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
