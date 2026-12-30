export interface SavedFilter {
  name: string
  include: string[]
  includeHidden?: boolean
}

export interface FilterExample extends SavedFilter {
  group: 'part' | 'language'
}

export const SAVED_FILTER_EXAMPLES: readonly FilterExample[] = [
  {
    group: 'part',
    name: 'Backend',
    include: [
      'app/Http/**',
      'server/**',
      'api/**',
      'backend/**',
      '**/*.php',
      '**/*.py',
      '**/*.rb',
      '**/*.go',
      '**/*.java',
      '**/*.kt',
      '**/*.cs',
      '**/*.rs',
      '**/*.sql',
    ],
  },
  {
    group: 'part',
    name: 'Frontend',
    include: ['resources/js/**', 'frontend/**', '**/*.vue', '**/*.svelte', '**/*.tsx', '**/*.jsx', '**/*.html', '**/*.css', '**/*.scss'],
  },
  {
    group: 'part',
    name: 'Tests',
    include: [
      'tests/**',
      'test/**',
      '**/__tests__/**',
      '**/*.test.*',
      '**/*.spec.*',
      '**/test_*.py',
      '**/*_test.*',
      '**/*_spec.rb',
      '**/*Test.php',
      '**/*Test.java',
    ],
  },
  { group: 'part', name: 'Docs', include: ['docs/**', '**/*.md', '**/*.mdx', '**/*.rst'] },
  {
    group: 'part',
    name: 'AI',
    include: ['**/CLAUDE.md', '**/AGENTS.md', '.claude/**', '.cursor/**', '.github/copilot-instructions.md', '**/*.mdc'],
  },
  {
    group: 'language',
    name: 'JavaScript',
    include: ['**/*.js', '**/*.jsx', '**/*.mjs', '**/*.cjs', '**/*.ts', '**/*.tsx', '**/*.vue', '**/*.svelte'],
  },
  { group: 'language', name: 'Python', include: ['**/*.py', '**/*.ipynb', '**/requirements*.txt', '**/pyproject.toml'] },
  { group: 'language', name: 'PHP', include: ['**/*.php', '**/composer.json'] },
  { group: 'language', name: 'Go', include: ['**/*.go', '**/go.mod'] },
  { group: 'language', name: 'Java', include: ['**/*.java', '**/*.kt', '**/pom.xml', '**/build.gradle*'] },
]

const nameKey = (name: string) => name.trim().toLowerCase()

export function splitLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

// The review keys its filter buttons by name, so a second filter with the same name is dropped.
export function cleanSavedFilters(filters: readonly SavedFilter[]): SavedFilter[] {
  const seen = new Set<string>()
  const clean: SavedFilter[] = []
  for (const filter of filters) {
    const name = filter.name.trim()
    const include = filter.include.map((pattern) => pattern.trim()).filter(Boolean)
    if (!name || !include.length || seen.has(nameKey(name))) continue
    seen.add(nameKey(name))
    clean.push({ name, include, includeHidden: filter.includeHidden === true })
  }
  return clean
}

export function missingExamples(filters: readonly Pick<SavedFilter, 'name'>[]): FilterExample[] {
  const taken = new Set(filters.map((filter) => nameKey(filter.name)))
  return SAVED_FILTER_EXAMPLES.filter((example) => !taken.has(nameKey(example.name))).map((example) => ({
    ...example,
    include: [...example.include],
  }))
}

// Status, search and smart filter choices have no path pattern, so a saved view keeps its file types and folders.
export function patternsFromView(extensions: readonly string[], folders: readonly string[]): string[] {
  if (!folders.length) return extensions.map((ext) => `**/*${ext}`)
  if (!extensions.length) return folders.map((folder) => `${folder}/**`)
  return folders.flatMap((folder) => extensions.map((ext) => `${folder}/**/*${ext}`))
}
