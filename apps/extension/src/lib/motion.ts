// One feel for every animation in PR Sift: a short pause so you see your click land, then a calm move that slows
// gently to a stop. Transform and opacity only where possible, so the browser moves layers instead of laying out.
export const EASE = 'cubic-bezier(0.2, 0, 0, 1)'
export const HOLD = 60
export const FADE = 160
export const GLIDE = 320

export const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

export const canAnimate = (el: Element) => !reduceMotion() && typeof (el as HTMLElement).animate === 'function'
