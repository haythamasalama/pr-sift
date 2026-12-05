// While the review covers the page, GitHub's page behind it must step aside:
// - inert: Chrome's Find (Ctrl/Cmd+F) skips inert content, so matches land in the review, not in the hidden page,
//   and Tab can't wander into it. Our host lives on <html>, outside <body>, so the review itself stays searchable.
// - overflow hidden on <html>: only the review scrolls, so there is one scrollbar and Find scrolls the right one.
// Returns a function that puts everything back exactly as it was.
export function coverPage(doc: Document = document): () => void {
  const { body, documentElement: root } = doc
  const wasInert = body.inert
  const overflow = root.style.overflow
  body.inert = true
  root.style.overflow = 'hidden'
  return () => {
    body.inert = wasInert
    root.style.overflow = overflow
  }
}
