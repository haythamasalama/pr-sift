// Finds where a name is defined and used by reading the lines, without a compiler. It goes by the name alone, so two
// functions with the same name are found together.

type Family = 'script' | 'php' | 'typed' | 'hash' | 'markup'

const FAMILIES: Record<Family, string> = {
  script: 'js jsx ts tsx mjs cjs mts cts',
  php: 'php',
  typed: 'java kt kts cs c h cc cpp hpp cxx m mm dart go rs swift scala groovy',
  hash: 'py pyi rb ex exs',
  markup: 'vue svelte astro html htm blade.php',
}
const FAMILY = new Map(Object.entries(FAMILIES).flatMap(([family, list]) => list.split(' ').map((ext) => [ext, family as Family])))

function familyOf(filename: string): Family | undefined {
  const name = filename.slice(filename.lastIndexOf('/') + 1).toLowerCase()
  return name.endsWith('.blade.php') ? 'markup' : FAMILY.get(name.slice(name.lastIndexOf('.') + 1))
}

/** A file's lines with comments and strings blanked out. Every other character keeps its column. */
export interface CodeText {
  family: Family
  ext: string
  lines: readonly string[]
  code: string[]
  /** Lines that belong to an import, also one that runs over several lines. */
  imports: boolean[]
}

interface Mode {
  end: string
  /** A template string holds code between `${` and `}`. */
  template?: boolean
  /** Braces open inside that code. */
  depth?: number
}

function blank(lines: readonly string[], family: Family, ext: string): string[] {
  const hash = family === 'hash' || ext === 'php'
  const slashes = family !== 'hash' && family !== 'markup'
  const quotes = family === 'markup' ? '' : ext === 'rs' || ext === 'swift' ? '"' : family === 'script' || ext === 'go' ? '"\'`' : '"\''
  const stack: Mode[] = []
  let inScript = false
  return lines.map((line) => {
    // The code of a component is between its script tags, and what is around them is markup.
    if (family === 'markup' && /<\/script/i.test(line)) inScript = false
    let out = ''
    let i = 0
    const skip = (count: number) => {
      out += ' '.repeat(Math.min(count, line.length - i))
      i += count
    }
    while (i < line.length) {
      const mode = stack.at(-1)
      const char = line[i]!
      if (mode && mode.depth === undefined) {
        if (mode.template && char === '\\') skip(2)
        else if (mode.template && line.startsWith('${', i)) {
          stack.push({ end: '}', depth: 0 })
          skip(2)
        } else if (line.startsWith(mode.end, i)) {
          stack.pop()
          skip(mode.end.length)
        } else skip(1)
        continue
      }
      if (mode && char === '{') mode.depth!++
      if (mode && char === '}' && mode.depth!-- === 0) {
        stack.pop()
        skip(1)
        continue
      }
      if (family === 'markup' && line.startsWith('<!--', i)) {
        stack.push({ end: '-->' })
        skip(4)
      } else if ((slashes || inScript) && line.startsWith('/*', i)) {
        stack.push({ end: '*/' })
        skip(2)
      } else if (
        ((slashes || inScript) && line.startsWith('//', i)) ||
        (hash && char === '#' && line[i + 1] !== '[' && !(ext === 'rb' && line[i - 1] === '"'))
      ) {
        skip(line.length - i)
      } else if (family === 'hash' && (line.startsWith('"""', i) || line.startsWith("'''", i))) {
        stack.push({ end: line.slice(i, i + 3) })
        skip(3)
      } else if (char === '`' && (quotes.includes('`') || inScript)) {
        stack.push({ end: '`', template: ext !== 'go' })
        skip(1)
      } else if (quotes.includes(char) || (inScript && (char === '"' || char === "'"))) {
        let end = i + 1
        while (end < line.length && line[end] !== char) end += line[end] === '\\' ? 2 : 1
        // An apostrophe that never closes on its line is not a string.
        if (end < line.length) skip(end + 1 - i)
        else {
          out += char
          i++
        }
      } else {
        out += char
        i++
      }
    }
    if (family === 'markup' && /<script\b[^>]*>\s*$/i.test(line)) inScript = true
    return out
  })
}

const IMPORT = /^\s*(?:import\b(?!\s*[(.])|from\s+\S+\s+import\b|export\s*(?:type\s*)?[{*]|namespace\s|package\s|using\s|#include\b)/
const OPENS = { '{': '}', '(': ')' } as const

function importLines(code: readonly string[], ext: string): boolean[] {
  let until = ''
  return code.map((line) => {
    if (until) {
      if (line.includes(until)) until = ''
      return true
    }
    // Inside a class of PHP, `use` takes in a trait, and that is a use of it.
    if (!IMPORT.test(line) && !(ext === 'rs' ? /^\s*(?:pub\s+)?use\s/ : /^use\s/).test(line)) return false
    for (const [open, close] of Object.entries(OPENS)) {
      if (line.lastIndexOf(open) > line.lastIndexOf(close)) until = close
    }
    return true
  })
}

const read = new WeakMap<readonly string[], Map<string, CodeText | null>>()

/** Null for a file without functions, such as Markdown or JSON. */
export function codeText(lines: readonly string[], filename: string): CodeText | null {
  const known = read.get(lines) ?? new Map<string, CodeText | null>()
  read.set(lines, known)
  const family = familyOf(filename)
  const ext = filename.slice(filename.lastIndexOf('.') + 1).toLowerCase()
  const key = `${family}.${ext}`
  if (!known.has(key)) {
    const code = family && blank(lines, family, ext)
    known.set(key, code ? { family, ext, lines, code, imports: importLines(code, ext) } : null)
  }
  return known.get(key)!
}

const NOT_NAMES = new Set(
  (
    'if else elseif elsif for foreach while until unless do switch case match catch try finally with when return yield await async new throw ' +
    'raise function func fun fn def defp class interface trait enum struct type extends implements typeof instanceof sizeof in is as of ' +
    'not and or xor array list isset empty unset echo print exit die include include_once require require_once import export from use using ' +
    'namespace package const let var static public private protected readonly final abstract override super this self parent void delete ' +
    'default declare lambda assert del pass del go defer select chan map range make len cap append constructor __construct init null true false None True False'
  ).split(' '),
)
const NAME = /[A-Za-z_$][\w$]*/g
const isTypeName = (name: string) => /^[A-Z]/.test(name) && /[a-z]/.test(name)
const literal = (name: string) => name.replace(/\$/g, '\\$')

const MODIFIERS = '(?:(?:public|private|protected|static|async|override|abstract|readonly|final|get|set|export|default)\\s+)'
const ARGUMENTS = '\\((?:[^()]|\\((?:[^()]|\\([^()]*\\))*\\))*\\)'
const GENERIC = '(?:<[^>()]*>)?'

interface Patterns {
  defined: RegExp[]
  /** `const name = something(…)` may hold a function. It counts only when nothing better defines the name. */
  perhaps: RegExp[]
}

function patternsFor(name: string, { family }: CodeText): Patterns {
  const n = `${literal(name)}(?![\\w$])`
  const defined = [
    new RegExp(`\\b(?:class|interface|trait|enum|struct|record|protocol|object|module|defmodule|type)\\s+${n}`),
    new RegExp(
      `\\b(?:function\\s*\\*?|func|fun|fn|def|defp|macro_rules!)\\s*(?:\\([^)]*\\)\\s*|&\\s*|<[^>]*>\\s*)?(?:[\\w$<>]+[.:])?(?<![\\w$])${n}`,
    ),
  ]
  const perhaps: RegExp[] = []
  if (family === 'script' || family === 'markup') {
    const body = `(?:async\\s*)?(?:function\\b|[\\w$]+\\s*=>|${GENERIC}\\s*${ARGUMENTS}\\s*(?::[^=]+)?=>|${GENERIC}\\s*\\([^()]*$)`
    defined.push(
      new RegExp(`\\b(?:const|let|var)\\s+${n}\\s*(?::[^=]+)?=\\s*${body}`),
      new RegExp(`^\\s*${MODIFIERS}*[*#]?${n}\\s*${GENERIC}${ARGUMENTS}\\s*(?::[^={]+)?\\{`),
      new RegExp(`^\\s*${MODIFIERS}+[*#]?${n}\\s*${GENERIC}\\([^()]*$`),
      new RegExp(`^\\s*${MODIFIERS}*#?${n}\\s*[:=]\\s*(?:async\\s*)?(?:function\\b|[\\w$]+\\s*=>|${ARGUMENTS}\\s*(?::[^=]+)?=>)`),
    )
    perhaps.push(new RegExp(`^(?:export\\s+)?(?:const|let|var)\\s+${n}\\s*(?::[^=]+)?=`))
  }
  if (family === 'typed')
    defined.push(
      new RegExp(
        `^\\s*(?!(?:return|new|throw|else|case|await|yield|delete|goto|in|if|while|for)\\b)(?:[\\w<>\\[\\],.:?*&@]+\\s+)+[*&]*(?:\\w+::)?(?<![\\w$])${n}\\s*${GENERIC}\\((?:[^;]*\\)[\\w\\s,.]*(?:\\{.*|=>.*)?|[^;()]*)$`,
      ),
    )
  return { defined, perhaps }
}

export interface NameSpot {
  /** Counted from 1. */
  line: number
  /** Counted from 0. */
  col: number
  text: string
  kind: 'definition' | 'perhaps' | 'use'
}

const HANDLER = /(?:(?:@|v-on:)[\w:.-]+=["']|\bon[A-Z]\w*=\{)$/

function isUsed(file: CodeText, at: number, col: number, name: string): boolean {
  const line = file.code[at]!
  const after = line.slice(col + name.length)
  // `App\Models` in a longer path is not the class at its end.
  if (after.startsWith('\\')) return false
  if (/^\s*(?:<[\w\s,.[\]|]*>|\?\.|!)?\(/.test(after)) return true
  const before = line.slice(0, col)
  if (HANDLER.test(before) && /^["'}]/.test(after)) return true
  if (file.ext === 'rb' && /\.$/.test(before)) return true
  if (!isTypeName(name)) return false
  // Words of a page's text begin with a capital too, so in markup only a tag names a component.
  return file.family !== 'markup' || inScript(file, at) || /<\/?$/.test(before)
}

const scripts = new WeakMap<CodeText, boolean[]>()
function inScript(file: CodeText, at: number): boolean {
  let known = scripts.get(file)
  if (!known) {
    let inside = false
    known = file.lines.map((line) => {
      if (/<\/script/i.test(line)) inside = false
      const was = inside
      if (/<script\b[^>]*>\s*$/i.test(line)) inside = true
      return was
    })
    scripts.set(file, known)
  }
  return known[at]!
}

/** Every place in a file that defines or uses a name. Comments, strings and imports are left out. */
export function nameSpots(lines: readonly string[], filename: string, name: string): NameSpot[] {
  const file = codeText(lines, filename)
  if (!file) return []
  const { defined, perhaps } = patternsFor(name, file)
  const whole = new RegExp(`(?<![\\w$])${literal(name)}(?![\\w$])`, 'g')
  const spots: NameSpot[] = []
  file.code.forEach((code, i) => {
    if (file.imports[i] || !code.includes(name)) return
    let isDefined: NameSpot['kind'] | '' = defined.some((p) => p.test(code))
      ? 'definition'
      : perhaps.some((p) => p.test(code))
        ? 'perhaps'
        : ''
    for (const { index: col } of code.matchAll(whole)) {
      const kind = isDefined || (isUsed(file, i, col, name) ? 'use' : '')
      // A line defines a name once. The same name again on it is a call.
      isDefined = ''
      if (kind) spots.push({ line: i + 1, col, text: lines[i]!, kind })
    }
  })
  return spots
}

export interface NameRange {
  from: number
  to: number
  name: string
}

const DEFINES =
  /(?:\b(?:function\s*\*?|func|fun|fn|def|defp|class|interface|trait|enum|struct|record|protocol|object|module|type)\s+&?|\bfunc\s*\([^)]*\)\s*)$/

/** The names in a line that can be asked about: functions where they are called or defined, and classes. */
export function namesInLine(file: CodeText, at: number): NameRange[] {
  const line = file.code[at]!
  const found: NameRange[] = []
  const isImport = file.imports[at]!
  if (isImport && /^\s*(?:namespace|package|#include)\b/.test(line)) return found
  for (const match of line.matchAll(NAME)) {
    const name = match[0]
    const from = match.index
    if (NOT_NAMES.has(name) || name.length < 2 || line[from - 1]?.match(/[\w$]/)) continue
    // `$total(` of PHP calls whatever the variable holds, which has no place to go to.
    if (name.startsWith('$') && file.ext === 'php') continue
    const to = from + name.length
    const isLast = !/^(?:\\|\.|::|\s+as\b)/.test(line.slice(to))
    if (
      isImport
        ? isLast
        : isUsed(file, at, from, name) ||
          DEFINES.test(line.slice(0, from)) ||
          ((file.family === 'script' || file.family === 'markup') &&
            /^\s*[:=]\s*(?:async\b|function\b|[\w$]+\s*=>|\()/.test(line.slice(to)) &&
            patternsFor(name, file).defined.some((p) => p.test(line)))
    )
      found.push({ from, to, name })
  }
  return found
}
