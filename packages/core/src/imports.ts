import type { DiffRow } from './types'

/** One import statement: where it points, and what it brings in, which stays the same when only the path moves. */
export interface ImportStatement {
  path: string
  names: string
}

interface Language {
  /** The first line of a statement that goes on over several lines. */
  opens: RegExp
  closes: RegExp
  parse: (statement: string) => ImportStatement | null
}

const NEVER = /$^/
const last = (path: string, separator: RegExp) => path.split(separator).filter(Boolean).at(-1) ?? path
const list = (text: string) =>
  text
    .split(',')
    .map((part) => part.trim().replace(/\s+/g, ' '))
    .filter(Boolean)
    .sort()
    .join(', ')

const quoted = (statement: string, pattern: RegExp): ImportStatement | null => {
  const m = pattern.exec(statement)
  if (!m) return null
  const path = m.groups!.path!
  return { path, names: list((m.groups!.names ?? '').replace(/[{}]/g, ',')) || last(path, /\//) }
}

const SCRIPT_IMPORT =
  /^(?:import|export)\s+(?:type\s+)?(?:(?<names>(?:[\w$]+\s*,\s*)?(?:\*(?:\s*as\s+[\w$]+)?|\{[^{}]*\})|[\w$]+)\s*from\s*)?(['"])(?<path>[^'"]+)\2(?:\s+(?:with|assert)\s*\{[^{}]*\})?;?$/
const SCRIPT_REQUIRE = /^(?:const|let|var)\s+(?<names>[\w$]+|\{[^{}]*\})\s*=\s*require\((['"])(?<path>[^'"]+)\2\);?$/

const script: Language = {
  opens: /^(?:import|export)\s+(?:type\s+)?(?:[\w$]+\s*,\s*)?\{[^}]*$/,
  closes: /\}/,
  parse: (s) => quoted(s, SCRIPT_IMPORT) ?? quoted(s, SCRIPT_REQUIRE),
}

// A `use` inside a class body adds a trait, which changes behaviour, so only statements at the start of a line count.
const php: Language = {
  opens: /^use\s+[\\\w\s]+\{[^}]*$/,
  closes: /\}/,
  parse: (s) => {
    const group = /^use\s+(?:(?:function|const)\s+)?([\\\w]+)\\\{([^{}]*)\};$/.exec(s)
    if (group) return { path: group[1]!, names: list(group[2]!) }
    const one = /^use\s+(?:(?:function|const)\s+)?([\\\w]+)(\s+as\s+\w+)?;$/.exec(s)
    return one ? { path: one[1]!, names: last(one[1]!, /\\/) + (one[2] ?? '').replace(/\s+/g, ' ') } : null
  },
}

const python: Language = {
  opens: /^from\s+[\w.]+\s+import\s+\([^)]*$/,
  closes: /\)/,
  parse: (s) => {
    const from = /^from\s+([\w.]+)\s+import\s+\(?([\w\s,*]+)\)?$/.exec(s)
    if (from) return { path: from[1]!, names: list(from[2]!) }
    const plain = /^import\s+([\w.]+)(\s+as\s+\w+)?$/.exec(s)
    return plain ? { path: plain[1]!, names: last(plain[1]!, /\./) + (plain[2] ?? '') } : null
  },
}

const single = (pattern: RegExp, separator: RegExp): Language => ({
  opens: NEVER,
  closes: NEVER,
  parse: (s) => {
    const m = pattern.exec(s)
    return m ? { path: m[1]!, names: last(m[1]!, separator) + (m[2] ?? '') } : null
  },
})

const jvm = single(/^import\s+(?:static\s+)?([\w.]+(?:\.\*)?)(\s+as\s+\w+)?;?$/, /\./)
const csharp = single(/^(?:global\s+)?using\s+(?:static\s+)?([\w.]+);$/, /\./)
const rust = single(/^(?:pub\s+)?use\s+([\w:]+(?:::\{[^{}]*\})?)(\s+as\s+\w+)?;$/, /::(?!.*\{)|::(?=\{)/)
const ruby = single(/^require(?:_relative)?\s+['"]([^'"]+)['"]$/, /\//)
const styles = single(/^@(?:import|use|forward)\s+['"]([^'"]+)['"]([^;]*);$/, /\//)
const include = single(/^#\s*include\s+[<"]([^>"]+)[>"]$/, /\//)

const LANGUAGES: [RegExp, Language][] = [
  [/\.(?:[cm]?[jt]sx?|vue|svelte|astro)$/i, script],
  [/\.php$/i, php],
  [/\.pyi?$/i, python],
  [/\.(?:java|kts?|scala|groovy)$/i, jvm],
  [/\.cs$/i, csharp],
  [/\.rs$/i, rust],
  [/\.rb$/i, ruby],
  [/\.(?:css|s[ac]ss|less)$/i, styles],
  [/\.(?:c|cc|cpp|h|hpp|m|mm)$/i, include],
]

/** Statements longer than this are not followed, so a stray brace cannot swallow the rest of a file. */
const MAX_LINES = 200

export interface SideImports {
  /** Import statements with at least one changed line. */
  touched: ImportStatement[]
  /** Changed lines that belong to an import statement. */
  rows: Set<DiffRow>
}

/** The import statements a change touches on one side of the diff. */
export function importsOnSide(filename: string, rows: DiffRow[], side: 'old' | 'new'): SideImports {
  const out: SideImports = { touched: [], rows: new Set() }
  const language = LANGUAGES.find(([pattern]) => pattern.test(filename))?.[1]
  if (!language) return out
  const changed = side === 'old' ? 'del' : 'add'
  const lines = rows.filter((r) => r.kind === changed || r.kind === 'ctx' || r.kind === 'hunk')
  for (let i = 0; i < lines.length; i++) {
    const first = lines[i]!
    if (first.kind === 'hunk') continue
    const statement = [first]
    if (language.opens.test(first.text.trimEnd())) {
      while (statement.length < MAX_LINES) {
        const next = lines[i + statement.length]
        if (!next || next.kind === 'hunk') break
        statement.push(next)
        if (language.closes.test(next.text)) break
      }
    }
    const text = statement.map((r, at) => (at ? r.text.trim() : r.text.trimEnd())).join(' ')
    const parsed = language.parse(text)
    if (!parsed) continue
    i += statement.length - 1
    const mine = statement.filter((r) => r.kind === changed)
    if (!mine.length) continue
    out.touched.push(parsed)
    for (const row of mine) out.rows.add(row)
  }
  return out
}
