import { parsePatch } from './diff'
import { matchesScope } from './scopes'
import type { PrFile } from './types'

export interface AttentionHit {
  file: string
  line?: number
  side?: 'new' | 'old'
  text?: string
}

export interface AttentionPoint {
  id: string
  label: string
  /** Empty when the point is about the pull request as a whole. */
  hits: AttentionHit[]
}

interface LineRule {
  id: string
  label: string
  side: 'add' | 'del'
  test: RegExp
  only?: (filename: string) => boolean
}

const isTest = (f: string) => matchesScope(f, 'cat:tests')
const isDocs = (f: string) => matchesScope(f, 'cat:docs')
const isMigration = (f: string) => matchesScope(f, 'cat:migrations')
const isCode = (f: string) => /\.(?:[cm]?[jt]sx?|vue|svelte|php|py|rb|go|rs|java|kts?|cs|swift|c|cc|cpp|scala|dart)$/i.test(f)
const isSource = (f: string) => isCode(f) && !isTest(f) && !isDocs(f) && !isMigration(f) && !/\.config\.[a-z]+$/i.test(f)

const LINE_RULES: LineRule[] = [
  { id: 'conflict-markers', label: 'Merge conflict markers left in', side: 'add', test: /^(?:<{7}|>{7}) / },
  {
    id: 'secrets',
    label: 'Looks like a secret',
    side: 'add',
    test: /-----BEGIN [A-Z ]*PRIVATE KEY|\bAKIA[0-9A-Z]{16}\b|\bgh[pousr]_\w{30,}|\bsk_live_\w{10,}|(?:api[_-]?key|secret|passw(?:or)?d|access[_-]?token)['"]?\s*(?:=>|[:=])\s*['"][^'"\s$]{8,}['"]/i,
    only: (f) => !isTest(f) && !isDocs(f),
  },
  {
    id: 'destructive-sql',
    label: 'Drops or empties data',
    side: 'add',
    test: /\b(?:DROP\s+(?:TABLE|COLUMN|DATABASE)|TRUNCATE\s+TABLE|DELETE\s+FROM)\b|\b(?:dropColumn|dropIfExists|dropTable|remove_column|drop_table)\b/i,
    only: (f) => isMigration(f) || /\.sql$/i.test(f),
  },
  {
    id: 'debug',
    label: 'Debug code left in',
    side: 'add',
    test: /^\s*(?:console\.(?:log|debug|dir)\(|debugger\b|dd\(|dump\(|var_dump\(|print_r\(|binding\.pry|breakpoint\(\))/,
    only: isSource,
  },
  {
    id: 'skipped-tests',
    label: 'Tests skipped or narrowed',
    side: 'add',
    test: /\b(?:it|test|describe)\.(?:skip|only)\(|\bx(?:it|describe)\(|markTestSkipped|markTestIncomplete|@pytest\.mark\.skip|->skip\(/,
    only: isTest,
  },
  {
    id: 'empty-catch',
    label: 'Errors swallowed',
    side: 'add',
    test: /catch\s*(?:\([^)]*\))?\s*\{\s*\}|\.catch\(\(\)\s*=>\s*(?:\{\s*\}|undefined|null)\)|^\s*except[^:]*:\s*pass\b/,
    only: isSource,
  },
  {
    id: 'new-throws',
    label: 'New errors thrown, callers may need to handle them',
    side: 'add',
    test: /^\s*(?:throw|raise)\s/,
    only: isSource,
  },
  {
    id: 'removed-checks',
    label: 'Permission or validation checks removed',
    side: 'del',
    test: /\b(?:authorize|can|cannot|hasPermission|hasRole|middleware|validate|abort_if|abort_unless|isAuthenticated|requireAuth)\s*\(/i,
    only: isSource,
  },
  { id: 'todo', label: 'TODO or FIXME added', side: 'add', test: /\b(?:TODO|FIXME|HACK|XXX)\b/ },
]

const LARGE = 300

const fileHits = (files: PrFile[]): AttentionHit[] => files.map((f) => ({ file: f.filename }))

/** Places worth a look, found by pattern. They point at code to read; they are not a verdict on it. */
export function attentionPoints(files: readonly PrFile[]): AttentionPoint[] {
  const points: AttentionPoint[] = []
  const add = (id: string, label: string, hits: AttentionHit[]) => void (hits.length && points.push({ id, label, hits }))

  const hits = new Map<string, AttentionHit[]>(LINE_RULES.map((r) => [r.id, []]))
  for (const f of files) {
    const rules = LINE_RULES.filter((r) => !r.only || r.only(f.filename))
    for (const row of parsePatch(f.patch ?? '')) {
      if (row.kind !== 'add' && row.kind !== 'del') continue
      for (const rule of rules) {
        if (rule.side !== row.kind || !rule.test.test(row.text)) continue
        // A secret is pointed at, never copied into an answer.
        const text = rule.id === 'secrets' ? undefined : row.text.trim().slice(0, 160)
        hits.get(rule.id)!.push({
          file: f.filename,
          line: Number(row.kind === 'add' ? row.newNo : row.oldNo),
          side: row.kind === 'add' ? 'new' : 'old',
          text,
        })
      }
    }
  }
  for (const rule of LINE_RULES) add(rule.id, rule.label, hits.get(rule.id)!)

  const pick = (test: (f: PrFile) => boolean) => fileHits(files.filter(test))
  add(
    'migrations',
    'Database migrations',
    pick((f) => isMigration(f.filename)),
  )
  add(
    'ci',
    'CI, Docker or deploy files',
    pick((f) => matchesScope(f.filename, 'cat:ci')),
  )
  add(
    'dependencies',
    'Dependencies changed',
    pick((f) =>
      /(?:^|\/)(?:package\.json|composer\.json|requirements[^/]*\.txt|pyproject\.toml|go\.mod|Cargo\.toml|Gemfile|pom\.xml|build\.gradle(?:\.kts)?)$/.test(
        f.filename,
      ),
    ),
  )
  add(
    'env',
    'Environment files',
    pick((f) => /(?:^|\/)\.env(?:\.[\w.-]+)?$/.test(f.filename)),
  )
  add(
    'access',
    'Sign-in and permission code',
    pick((f) => isSource(f.filename) && /auth|permission|polic(?:y|ies)|middleware|guard|login|session/i.test(f.filename)),
  )
  add(
    'deleted-tests',
    'Tests deleted',
    pick((f) => f.status === 'removed' && isTest(f.filename)),
  )
  add(
    'large',
    `More than ${LARGE} changed lines in one file`,
    pick((f) => f.additions + f.deletions > LARGE && isSource(f.filename)),
  )
  add(
    'unreadable',
    'Files with no readable diff (binary or too large)',
    pick((f) => !f.patch && f.status !== 'renamed'),
  )
  const source = files.filter((f) => isSource(f.filename))
  if (source.length && !files.some((f) => isTest(f.filename) && f.status !== 'removed'))
    points.push({ id: 'no-tests', label: 'Code changed and no test file did', hits: [] })
  return points
}
