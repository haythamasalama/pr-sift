import type { PrFile, TreeNode } from './types'

export function buildTree(files: PrFile[]): TreeNode {
  const root: TreeNode = { name: '', path: '', count: 0, dirs: [], files: [] }
  // By path, so a folder with thousands of folders in it does not search them all for every file.
  const known = new Map<string, TreeNode>()
  for (const f of files) {
    const parts = f.filename.split('/')
    let node = root
    node.count++
    for (let i = 0; i < parts.length - 1; i++) {
      const name = parts[i]!
      const path = node.path ? `${node.path}/${name}` : name
      let child = known.get(path)
      if (!child) {
        child = { name, path, count: 0, dirs: [], files: [] }
        known.set(path, child)
        node.dirs.push(child)
      }
      child.count++
      node = child
    }
    node.files.push(f)
  }
  const sort = (n: TreeNode) => {
    n.dirs.sort((a, b) => a.name.localeCompare(b.name))
    n.dirs.forEach(sort)
  }
  sort(root)
  return root
}

export function collectFiles(node: TreeNode): PrFile[] {
  return [...node.files, ...node.dirs.flatMap(collectFiles)]
}

/** Joins a folder that holds only one folder with that folder, as GitHub does: `src/Domain` becomes one row. */
export function compactTree(node: TreeNode): TreeNode {
  const dirs = node.dirs.map((d) => {
    let dir = d
    let name = d.name
    while (dir.files.length === 0 && dir.dirs.length === 1) {
      dir = dir.dirs[0]!
      name = `${name}/${dir.name}`
    }
    return { ...compactTree(dir), name }
  })
  return { ...node, dirs }
}

const NOISE = /^(tests?|__tests__|specs?|docs?|lang|locales?|translations?|snapshots?|__snapshots__|fixtures|dist|build|vendor|\.[\w-]+)$/i

/** A folder a new user can hide to see the rest stay: tests, docs and the like first, and never one that holds every file. */
export function folderToHide(tree: TreeNode): string | undefined {
  const all = (node: TreeNode): TreeNode[] => node.dirs.flatMap((dir) => [dir, ...all(dir)])
  const folders = all(compactTree(tree)).filter((dir) => dir.count < tree.count)
  const noisy = folders.filter((dir) => dir.name.split('/').some((part) => NOISE.test(part)))
  // The largest noise, or else the largest folder that leaves most files where they are.
  const small = folders.filter((dir) => dir.count <= tree.count / 2)
  const pick = [noisy, small, folders].find((list) => list.length) ?? []
  return pick.reduce<TreeNode | undefined>((best, dir) => (!best || dir.count > best.count ? dir : best), undefined)?.path
}
