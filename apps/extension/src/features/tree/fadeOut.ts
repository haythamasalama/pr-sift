import { isEmptying, isLeaving } from '../../lib/leaving'
import { canAnimate, EASE, FADE, GLIDE, HOLD } from '../../lib/motion'

export { markLeaving } from '../../lib/leaving'

// A tree row you mark viewed while viewed files are hidden fades, then folds away, so the rows below slide up
// instead of jumping. Rows that leave because a filter or search changed go at once.
export function fadeOut(node: Element, done: () => void) {
  const el = node as HTMLElement
  const path = el.dataset.leave
  if (!(isLeaving(path) || isEmptying(path)) || !canAnimate(el)) return done()
  el.style.overflow = 'hidden'
  el.style.pointerEvents = 'none'
  el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE, easing: 'ease-out', delay: HOLD, fill: 'both' })
  el.animate([{ height: `${el.offsetHeight}px` }, { height: '0px' }], {
    duration: GLIDE,
    easing: EASE,
    delay: HOLD + 40,
    fill: 'both',
  }).onfinish = done
}
