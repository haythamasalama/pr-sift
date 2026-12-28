import { onScopeDispose, shallowRef } from 'vue'

export function useUpdateWatcher(check: () => Promise<boolean>, intervalMs = 30_000) {
  const available = shallowRef(false)
  let busy = false

  async function tick() {
    if (busy || available.value || document.hidden) return
    busy = true
    try {
      if (await check()) available.value = true
    } finally {
      busy = false
    }
  }

  const onVisible = () => {
    if (!document.hidden) void tick()
  }
  // Coming back to the tab, the window or the internet checks at once, so a push made meanwhile shows without waiting.
  const timer = window.setInterval(tick, intervalMs)
  document.addEventListener('visibilitychange', onVisible)
  window.addEventListener('focus', onVisible)
  window.addEventListener('online', onVisible)
  onScopeDispose(() => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', onVisible)
    window.removeEventListener('focus', onVisible)
    window.removeEventListener('online', onVisible)
  })

  return { available, check: tick, dismiss: () => (available.value = false) }
}
