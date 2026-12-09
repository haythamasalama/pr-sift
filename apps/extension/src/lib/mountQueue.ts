import { whenIdle } from './idle'

// Cards fill in their code one after another while the browser is idle, in page order, so every file ends up in the
// page and the browser's find (Ctrl+F or Cmd+F) can reach it, without building a long review all at once.
const queue: (() => void)[] = []
let cancel: (() => void) | null = null

// Builds cards for a few milliseconds at a time, so scrolling and typing stay smooth meanwhile.
function run() {
  cancel = null
  const until = performance.now() + 12
  do queue.shift()?.()
  while (queue.length && performance.now() < until)
  if (queue.length) cancel = whenIdle(run, 500)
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
