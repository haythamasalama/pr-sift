// A tree row you mark viewed while viewed files are hidden fades and folds away instead of vanishing.
// Only rows marked here animate: rows that leave because a filter or search changed go at once.
const leaving = new Set<string>()
const reduceMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

// Marks the path and every folder above it, so a folder that empties out with it fades too.
export function markLeaving(path: string) {
  const parts = path.split('/')
  for (let i = 1; i <= parts.length; i++) {
    const key = parts.slice(0, i).join('/')
    leaving.add(key)
    setTimeout(() => leaving.delete(key), 1000)
  }
}

export function fadeOut(node: Element, done: () => void) {
  const el = node as HTMLElement
  if (!leaving.delete(el.dataset.leave ?? '') || reduceMotion || typeof el.animate !== 'function') return done()
  const height = `${el.offsetHeight}px`
  el.style.overflow = 'hidden'
  el.animate(
    [
      { opacity: 1, transform: 'translateX(0)', height },
      { opacity: 0, transform: 'translateX(8px)', height, offset: 0.5 },
      { opacity: 0, transform: 'translateX(8px)', height: '0px' },
    ],
    { duration: 360, easing: 'ease-in-out' },
  ).onfinish = done
}
