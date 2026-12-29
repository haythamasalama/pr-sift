// While the review covers the page, GitHub's page behind it must step aside:
// - inert: Chrome's Find (Ctrl/Cmd+F) skips inert content, so matches land in the review, not in the hidden page,
//   and Tab can't wander into it. Our host lives on <html>, outside <body>, so the review itself stays searchable.
// - overflow hidden on <html>: only the review scrolls, so there is one scrollbar and Find scrolls the right one.
// Panels can stack (a review opened from the pull request list), so the page comes back when the last one goes.
// Returns a function that puts everything back exactly as it was.
let covers = 0
let restore = () => {}
export function coverPage(doc: Document = document): () => void {
  const root = doc.documentElement
  if (covers++ === 0) {
    let body = doc.body
    const wasInert = body.inert
    const overflow = root.style.overflow
    // GitHub swaps the whole body when it moves between pages, such as on Back from a review to the list.
    const swaps = new MutationObserver(() => {
      if (doc.body === body || !doc.body) return
      body = doc.body
      body.inert = true
    })
    swaps.observe(root, { childList: true })
    restore = () => {
      swaps.disconnect()
      body.inert = wasInert
      root.style.overflow = overflow
    }
    body.inert = true
    root.style.overflow = 'hidden'
  }
  let done = false
  return () => {
    if (done) return
    done = true
    if (--covers === 0) restore()
  }
}
