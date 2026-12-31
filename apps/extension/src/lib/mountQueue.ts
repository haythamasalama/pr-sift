import { nextTick } from 'vue'
import { whenIdle } from './idle'

// Cards fill in their code one after another while the browser is idle, in page order, so every file ends up in the
// page and the browser's find (Ctrl+F or Cmd+F) can reach it, without building a long review all at once.
const queue: (() => void)[] = []
let cancel: (() => void) | null = null

// Builds cards for a few milliseconds at a time, so moving, scrolling and typing stay smooth meanwhile. A task only asks
// for its card, and Vue builds it after: without the wait, the whole review would be built in one go.
async function run() {
  const until = performance.now() + 12
  do {
    queue.shift()?.()
    await nextTick()
  } while (queue.length && performance.now() < until)
  cancel = queue.length ? whenIdle(run, 500) : null
}

/** Runs `task` when the browser has a moment. Returns a function that drops it if it has not run yet. */
export function mountWhenIdle(task: () => void): () => void {
  queue.push(task)
  if (!cancel) cancel = whenIdle(run, 500)
  return () => {
    const i = queue.indexOf(task)
    if (i >= 0) queue.splice(i, 1)
  }
}
