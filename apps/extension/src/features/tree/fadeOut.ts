import { canAnimate, EASE_OUT, NORMAL } from '../../lib/motion'

// A tree row you mark viewed while viewed files are hidden fades and folds away instead of vanishing.
// Only rows marked here animate: rows that leave because a filter or search changed go at once.
const leaving = new Set<string>()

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
  if (!leaving.delete(el.dataset.leave ?? '') || !canAnimate(el)) return done()
  // Rows are short, so folding the height is cheap; fading and folding together reads as one soft motion.
  el.style.overflow = 'hidden'
  el.animate(
    [
      { opacity: 1, height: `${el.offsetHeight}px` },
      { opacity: 0, height: '0px' },
    ],
    { duration: NORMAL, easing: EASE_OUT },
  ).onfinish = done
}
