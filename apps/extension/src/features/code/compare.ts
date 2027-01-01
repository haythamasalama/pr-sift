/** One side of two files that are compared. Lines are counted from 0. */
export interface SideRows {
  /** Empty rows before a line, by its number. The number after the last line stands for the end. */
  gaps: ReadonlyMap<number, number>
  /** Runs of lines that the other file does not have. */
  changed: readonly { from: number; to: number }[]
}

/** Lines that match, in order: `count` of them from `a` in the first file and from `b` in the second. */
interface Run {
  a: number
  b: number
  count: number
}

// Past this many cells a stretch without a single line of its own counts as changed, so the time never explodes.
const MOST_CELLS = 400_000

/** Numbers that are equal where the lines are, since comparing numbers is fast. */
function numbered(...files: (readonly string[])[]): Int32Array[] {
  const ids = new Map<string, number>()
  return files.map((lines) =>
    Int32Array.from(lines, (line) => {
      const known = ids.get(line)
      if (known !== undefined) return known
      ids.set(line, ids.size)
      return ids.size - 1
    }),
  )
}

/** The lines that stand once in both stretches, in the longest order the two share. */
function anchors(a: Int32Array, b: Int32Array, fromA: number, toA: number, fromB: number, toB: number): [number, number][] {
  const once = new Map<number, { a: number; b: number }>()
  for (let i = fromA; i < toA; i++) once.set(a[i]!, { a: once.has(a[i]!) ? -1 : i, b: -1 })
  const twice = new Set<number>()
  for (let j = fromB; j < toB; j++) {
    const seen = once.get(b[j]!)
    if (!seen) continue
    if (seen.b >= 0) twice.add(b[j]!)
    seen.b = j
  }
  const pairs: [number, number][] = []
  for (const [id, at] of once) if (at.a >= 0 && at.b >= 0 && !twice.has(id)) pairs.push([at.a, at.b])
  pairs.sort((x, y) => x[0] - y[0])

  const ends: number[] = []
  const before = new Int32Array(pairs.length)
  pairs.forEach(([, at], i) => {
    let low = 0
    let high = ends.length
    while (low < high) {
      const middle = (low + high) >> 1
      if (pairs[ends[middle]!]![1] < at) low = middle + 1
      else high = middle
    }
    before[i] = low ? ends[low - 1]! : -1
    ends[low] = i
  })
  const kept: [number, number][] = []
  for (let i = ends.at(-1) ?? -1; i >= 0; i = before[i]!) kept.push(pairs[i]!)
  return kept.reverse()
}

/** The longest lines in common of a short stretch, by trying everything. */
function everyWay(
  a: Int32Array,
  b: Int32Array,
  fromA: number,
  toA: number,
  fromB: number,
  toB: number,
  add: (a: number, b: number) => void,
) {
  const wide = toB - fromB + 1
  const best = new Uint16Array((toA - fromA + 1) * wide)
  for (let i = toA - fromA - 1; i >= 0; i--) {
    for (let j = wide - 2; j >= 0; j--) {
      const at = i * wide + j
      best[at] = a[fromA + i] === b[fromB + j] ? best[at + wide + 1]! + 1 : Math.max(best[at + wide]!, best[at + 1]!)
    }
  }
  for (let i = 0, j = 0; i < toA - fromA && j < toB - fromB;) {
    if (a[fromA + i] === b[fromB + j]) add(fromA + i++, fromB + j++)
    else if (best[(i + 1) * wide + j]! >= best[i * wide + j + 1]!) i++
    else j++
  }
}

/** The lines two files share. It goes by lines that stand only once, as `git diff --patience` does, so it stays fast on long files. */
function sameRuns(first: readonly string[], second: readonly string[]): Run[] {
  const [a, b] = numbered(first, second) as [Int32Array, Int32Array]
  const runs: Run[] = []
  const add = (at: number, bt: number, count = 1) => {
    const last = runs.at(-1)
    if (last && last.a + last.count === at && last.b + last.count === bt) last.count += count
    else if (count) runs.push({ a: at, b: bt, count })
  }
  // A list of work and not a function that calls itself, which a long file could run out of room for.
  const todo: ([number, number, number, number] | Run)[] = [[0, a.length, 0, b.length]]
  while (todo.length) {
    const next = todo.pop()!
    if (!Array.isArray(next)) {
      add(next.a, next.b, next.count)
      continue
    }
    let [fromA, toA, fromB, toB] = next
    const startA = fromA
    while (fromA < toA && fromB < toB && a[fromA] === b[fromB]) {
      fromA++
      fromB++
    }
    add(startA, fromB - (fromA - startA), fromA - startA)
    const endA = toA
    while (fromA < toA && fromB < toB && a[toA - 1] === b[toB - 1]) {
      toA--
      toB--
    }
    if (endA > toA) todo.push({ a: toA, b: toB, count: endA - toA })
    if (fromA === toA || fromB === toB) continue
    const fixed = anchors(a, b, fromA, toA, fromB, toB)
    if (fixed.length) {
      const between: typeof todo = []
      for (const [i, j] of fixed) {
        between.push([fromA, i, fromB, j], { a: i, b: j, count: 1 })
        fromA = i + 1
        fromB = j + 1
      }
      between.push([fromA, toA, fromB, toB])
      for (const part of between.reverse()) todo.push(part)
    } else if ((toA - fromA) * (toB - fromB) <= MOST_CELLS) everyWay(a, b, fromA, toA, fromB, toB, add)
  }
  return runs
}

/** Two files level with each other, like the two sides of a diff. */
export function compareFiles(first: readonly string[], second: readonly string[]): [SideRows, SideRows] {
  const gaps = [new Map<number, number>(), new Map<number, number>()] as const
  const changed: [SideRows['changed'][number][], SideRows['changed'][number][]] = [[], []]
  let a = 0
  let b = 0
  for (const run of [...sameRuns(first, second), { a: first.length, b: second.length, count: 0 }]) {
    const onlyA = run.a - a
    const onlyB = run.b - b
    if (onlyA) changed[0].push({ from: a, to: run.a })
    if (onlyB) changed[1].push({ from: b, to: run.b })
    if (onlyA < onlyB) gaps[0].set(run.a, onlyB - onlyA)
    if (onlyB < onlyA) gaps[1].set(run.b, onlyA - onlyB)
    a = run.a + run.count
    b = run.b + run.count
  }
  return [
    { gaps: gaps[0], changed: changed[0] },
    { gaps: gaps[1], changed: changed[1] },
  ]
}
