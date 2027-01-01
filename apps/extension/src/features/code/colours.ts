import type { Highlighter } from '../diff/highlight'

// Going back to a file that was open must not colour it again, and the colours of a few files are all there is room for.
const KEEP = 12
const known = new Map<readonly string[], string[] | null>()

export function knownColours(lines: readonly string[]): string[] | null {
  const html = known.get(lines)
  if (html === undefined) return null
  known.delete(lines)
  known.set(lines, html)
  return html
}

/** A file's lines as HTML. Null when the colours do not fit its lines. */
export function colours(highlighter: Highlighter, lines: readonly string[], filename: string): string[] | null {
  const html = highlighter.highlightSnippet(lines.join('\n'), filename).split('\n')
  known.set(lines, html.length === lines.length ? html : null)
  if (known.size > KEEP) known.delete(known.keys().next().value!)
  return known.get(lines)!
}
