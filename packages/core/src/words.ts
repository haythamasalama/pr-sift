import type { Range } from './codeBrowse'
import type { DiffRow } from './types'

/** Words of any language, and every other character alone. */
const TOKEN = /[\p{L}\p{M}\p{N}_]+|\s|[^\p{L}\p{M}\p{N}_\s]/gu
const WORD = /^[\p{L}\p{M}\p{N}_]/u
const MOST_PAIRS = 2500
const MOST_STEPS = 400_000

interface Line {
  text: string
  tokens: string[]
  bag: Map<string, number>
  weight: number
}

const weightOf = (token: string) => (WORD.test(token) ? token.length : token.trim() ? 1 : 0)

function lineOf(text: string): Line {
  const tokens = text.match(TOKEN) ?? []
  const bag = new Map<string, number>()
  let weight = 0
  for (const token of tokens) {
    const own = weightOf(token)
    if (!own) continue
    bag.set(token, (bag.get(token) ?? 0) + 1)
    weight += own
  }
  return { text, tokens, bag, weight }
}

/** How much two lines share, from 0 to 1. It is 0 for two that have too little in common to be one line that changed. */
function likeness(a: Line, b: Line): number {
  let shared = 0
  let words = 0
  for (const [token, count] of a.bag) {
    const both = Math.min(count, b.bag.get(token) ?? 0)
    shared += both * weightOf(token)
    if (both && WORD.test(token)) words += both
  }
  const whole = a.weight + b.weight
  const half = whole ? (2 * shared) / whole : 0
  const inside = shared / Math.max(1, Math.min(a.weight, b.weight))
  return half >= 0.5 || (inside >= 0.8 && words >= 2) ? Math.max(half, 0.5) : 0
}

/** Which removed line became which added one. Lines keep their order, and one with no match is left out. */
function pairs(dels: Line[], adds: Line[]): [number, number][] {
  const n = dels.length
  const m = adds.length
  if (n * m > MOST_PAIRS) return dels.slice(0, m).flatMap((line, i) => (likeness(line, adds[i]!) ? [[i, i] as [number, number]] : []))
  const like = dels.map((del) => adds.map((add) => likeness(del, add)))
  const best = Array.from({ length: n + 1 }, () => new Float64Array(m + 1))
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      best[i]![j] = Math.max(best[i + 1]![j]!, best[i]![j + 1]!, like[i]![j]! && like[i]![j]! + best[i + 1]![j + 1]!)
  const out: [number, number][] = []
  for (let i = 0, j = 0; i < n && j < m;) {
    if (like[i]![j]! && best[i]![j] === like[i]![j]! + best[i + 1]![j + 1]!) out.push([i++, j++])
    else if (best[i]![j] === best[i + 1]![j]) i++
    else j++
  }
  return out
}

function rangesOf({ text, tokens }: Line, changed: Uint8Array): Range[] {
  const out: Range[] = []
  let col = 0
  tokens.forEach((token, i) => {
    const to = col + token.length
    const last = out.at(-1)
    if (changed[i]) {
      if (last && !text.slice(last.to, col).trim()) last.to = to
      else out.push({ from: col, to })
    }
    col = to
  })
  // The space beside a word is not what changed, unless nothing else did.
  for (const range of out) {
    const part = text.slice(range.from, range.to)
    if (!part.trim()) continue
    range.from += part.length - part.trimStart().length
    if (range.to < text.length) range.to -= part.length - part.trimEnd().length
  }
  return out
}

/** What is different between two lines, as columns of each. */
function compare(a: Line, b: Line): [Range[], Range[]] {
  const x = a.tokens
  const y = b.tokens
  let start = 0
  while (start < x.length && start < y.length && x[start] === y[start]) start++
  let end = 0
  while (end < x.length - start && end < y.length - start && x[x.length - 1 - end] === y[y.length - 1 - end]) end++
  const n = x.length - start - end
  const m = y.length - start - end
  const goneA = new Uint8Array(x.length).fill(1, start, start + n)
  const goneB = new Uint8Array(y.length).fill(1, start, start + m)
  if (n && m && n * m <= MOST_STEPS) {
    const w = m + 1
    const best = new Uint32Array((n + 1) * w)
    // A shared space is worth less than any shared word, so words decide how the lines are laid on each other.
    const worth = (i: number) => 1 + 8 * weightOf(x[start + i]!)
    for (let i = n - 1; i >= 0; i--)
      for (let j = m - 1; j >= 0; j--)
        best[i * w + j] =
          x[start + i] === y[start + j] ? worth(i) + best[(i + 1) * w + j + 1]! : Math.max(best[(i + 1) * w + j]!, best[i * w + j + 1]!)
    for (let i = 0, j = 0; i < n && j < m;) {
      if (x[start + i] === y[start + j]) {
        goneA[start + i++] = 0
        goneB[start + j++] = 0
      } else if (best[(i + 1) * w + j]! >= best[i * w + j + 1]!) i++
      else j++
    }
  }
  return [rangesOf(a, goneA), rangesOf(b, goneB)]
}

/** The words that changed, by row. A line that was written anew is not in it: its own colour says it all. */
export function changedWords(rows: readonly DiffRow[]): Map<number, Range[]> {
  const out = new Map<number, Range[]>()
  for (let i = 0; i < rows.length;) {
    if (rows[i]!.kind !== 'del') {
      i++
      continue
    }
    const from = i
    while (rows[i]?.kind === 'del') i++
    const middle = i
    while (rows[i]?.kind === 'add') i++
    if (middle === i) continue
    const dels = rows.slice(from, middle).map((row) => lineOf(row.text))
    const adds = rows.slice(middle, i).map((row) => lineOf(row.text))
    for (const [d, a] of pairs(dels, adds)) {
      const [before, after] = compare(dels[d]!, adds[a]!)
      if (before.length) out.set(from + d, before)
      if (after.length) out.set(middle + a, after)
    }
  }
  return out
}
