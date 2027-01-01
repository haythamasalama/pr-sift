import { watchEffect } from 'vue'

/** Two pages that scroll as one while there are two of them. Setting them level starts with the one that leads. */
export function useScrollTogether(pages: () => (HTMLElement | null | undefined)[], leader: () => HTMLElement | null | undefined) {
  watchEffect(
    (onCleanup) => {
      const [left, right] = pages()
      if (!left || !right) return
      let asked: HTMLElement | null = null
      const level = (from: HTMLElement, to: HTMLElement) => {
        if (Math.abs(to.scrollTop - from.scrollTop) < 1) return
        // The other page answers with a scroll of its own, which must not move this one back.
        asked = to
        to.scrollTop = from.scrollTop
      }
      const onLeft = () => (asked === left ? (asked = null) : level(left, right))
      const onRight = () => (asked === right ? (asked = null) : level(right, left))
      left.addEventListener('scroll', onLeft, { passive: true })
      right.addEventListener('scroll', onRight, { passive: true })
      if (leader() === right) level(right, left)
      else level(left, right)
      onCleanup(() => {
        left.removeEventListener('scroll', onLeft)
        right.removeEventListener('scroll', onRight)
      })
    },
    { flush: 'post' },
  )
}
