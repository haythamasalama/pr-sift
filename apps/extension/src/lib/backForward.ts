type Listener = (event: PopStateEvent) => void

// early.js and content.js share this: they run in the same world, apart from GitHub's own scripts.
const world = globalThis as { prSiftBackForward?: Set<Listener> }

/**
 * Hears Back and Forward before GitHub does. A window calls its listeners in the order they were added, so only a script
 * that runs before GitHub's own can keep a move of PR Sift's from it.
 */
export function listenFirst(): Set<Listener> {
  if (!world.prSiftBackForward) {
    const listeners = new Set<Listener>()
    world.prSiftBackForward = listeners
    window.addEventListener('popstate', (event) => listeners.forEach((listener) => listener(event)), true)
  }
  return world.prSiftBackForward
}

export function onBackForward(listener: Listener): () => void {
  const listeners = listenFirst()
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
