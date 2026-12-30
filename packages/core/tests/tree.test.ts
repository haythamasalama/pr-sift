import { describe, expect, it } from 'vitest'
import { buildTree, collectFiles, compactTree, folderToHide } from '../src/tree'
import { file } from '../src/testing'

describe('buildTree', () => {
  const tree = buildTree([file('src/a/x.php'), file('src/a/y.php'), file('src/b/z.php'), file('root.json')])

  it('counts files per folder', () => {
    expect(tree.count).toBe(4)
    expect(tree.dirs.map((d) => [d.name, d.count])).toEqual([['src', 3]])
    expect(tree.dirs[0]!.dirs.map((d) => [d.name, d.count])).toEqual([
      ['a', 2],
      ['b', 1],
    ])
  })

  it('keeps top-level files on the root node', () => {
    expect(tree.files.map((f) => f.filename)).toEqual(['root.json'])
  })

  it('sorts folders alphabetically with full paths', () => {
    const t = buildTree([file('b/x'), file('a/x'), file('a/c/x')])
    expect(t.dirs.map((d) => d.path)).toEqual(['a', 'b'])
    expect(t.dirs[0]!.dirs[0]!.path).toBe('a/c')
  })
})

describe('collectFiles', () => {
  it('returns every file under a node', () => {
    const tree = buildTree([file('a/b/c.php'), file('a/d.php')])
    expect(
      collectFiles(tree.dirs[0]!)
        .map((f) => f.filename)
        .sort(),
    ).toEqual(['a/b/c.php', 'a/d.php'])
  })
})

describe('compactTree', () => {
  it('joins folders that hold a single folder and keeps the deepest path', () => {
    const tree = compactTree(
      buildTree([file('src/Domain/Core/a.php'), file('src/Domain/Core/b.php'), file('src/Http/c.php'), file('docs/x/y/z.md')]),
    )
    expect(tree.dirs.map((d) => d.name)).toEqual(['docs/x/y', 'src'])
    expect(tree.dirs[0]!.path).toBe('docs/x/y')
    expect(tree.dirs[1]!.dirs.map((d) => [d.name, d.path, d.count])).toEqual([
      ['Domain/Core', 'src/Domain/Core', 2],
      ['Http', 'src/Http', 1],
    ])
  })
})

describe('folderToHide', () => {
  const pick = (...names: string[]) => folderToHide(buildTree(names.map((name) => file(name))))

  it('picks the largest folder of tests, docs and the like', () => {
    expect(pick('src/a.ts', 'src/b.ts', 'src/c.ts', 'tests/a.ts', 'docs/a.md', 'docs/b.md')).toBe('docs')
    expect(pick('app/a.php', 'app/tests/Unit/a.php', 'app/tests/Unit/b.php')).toBe('app/tests/Unit')
  })

  it('picks a folder that leaves most files when there is no such noise', () => {
    expect(pick('src/a.ts', 'src/b.ts', 'src/c.ts', 'server/a.ts')).toBe('server')
  })

  it('never picks a folder that holds every file', () => {
    expect(pick('tests/a.ts', 'tests/b.ts')).toBeUndefined()
    expect(pick('a.ts')).toBeUndefined()
    expect(pick('src/a/x.ts', 'src/b/x.ts', 'src/b/y.ts')).toBe('src/a')
  })
})
