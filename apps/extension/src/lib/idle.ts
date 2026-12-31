export function whenIdle(task: () => void, timeout = 400): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(task, { timeout })
    return () => window.cancelIdleCallback(id)
  }
  const id = window.setTimeout(task, 0)
  return () => clearTimeout(id)
}

/** Runs `task` once what changed just now is on screen. A page nobody looks at paints nothing, so there it runs at once. */
export function afterPaint(task: () => void) {
  if (document.hidden) return task()
  requestAnimationFrame(() => setTimeout(task))
}
