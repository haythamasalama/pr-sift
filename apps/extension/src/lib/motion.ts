// One feel for every animation in PR Sift: short, and slowing gently to a stop.
// Opacity and transform only where possible, so the browser moves layers instead of laying the page out each frame.
export const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)'
export const FAST = 160
export const NORMAL = 220

export const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

export const canAnimate = (el: Element) => !reduceMotion() && typeof (el as HTMLElement).animate === 'function'

/** Fades an element out, a few pixels upwards. Resolves when it is gone from view. */
export async function fadeAway(el: HTMLElement, duration = FAST) {
  if (!canAnimate(el)) return
  await el.animate(
    [
      { opacity: 1, transform: 'translateY(0)' },
      { opacity: 0, transform: 'translateY(-4px)' },
    ],
    { duration, easing: EASE_OUT, fill: 'forwards' },
  ).finished
}

/** Fades an element in, from a few pixels lower. */
export function fadeIn(el: HTMLElement, duration = NORMAL) {
  if (!canAnimate(el)) return
  el.animate(
    [
      { opacity: 0, transform: 'translateY(4px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ],
    { duration, easing: EASE_OUT },
  )
}

/**
 * Slides elements up into their new place after something `by` pixels tall above them left, so they glide
 * instead of jumping. A tall gap starts from a third of the screen: far enough to read as movement, short
 * enough to stay quick. Only elements on screen move.
 */
export function slideUp(els: HTMLElement[], gap: number, viewport: DOMRect) {
  const by = Math.round(Math.min(gap, viewport.height / 3))
  if (by <= 0) return
  for (const el of els) {
    if (!canAnimate(el)) return
    const box = el.getBoundingClientRect()
    if (box.top > viewport.bottom) break
    el.animate([{ transform: `translateY(${by}px)` }, { transform: 'translateY(0)' }], {
      duration: NORMAL,
      easing: EASE_OUT,
    })
  }
}
