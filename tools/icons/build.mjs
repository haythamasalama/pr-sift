// Writes the drawings of the file and folder icons: `node tools/icons/build.mjs`.
// Run it after changing FILE_KINDS or FOLDER_KINDS in apps/extension/src/features/icons/names.ts.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { FILE_KINDS, FOLDER_KINDS } from '../../apps/extension/src/features/icons/names.ts'

const OUT = fileURLToPath(new URL('../../apps/extension/src/features/icons/drawings.json', import.meta.url))

// Both sets are MIT. Their notices are in apps/extension/THIRD_PARTY_NOTICES.md.
async function drawings(name, version) {
  const res = await fetch(`https://registry.npmjs.org/@iconify-json/${name}/-/${name}-${version}.tgz`)
  if (!res.ok) throw new Error(`${name}: ${res.status}`)
  const input = Buffer.from(await res.arrayBuffer())
  const json = execFileSync('tar', ['-xzO', 'package/icons.json'], { input, maxBuffer: 64 * 1024 * 1024 })
  return JSON.parse(json).icons
}

const [soft, material] = await Promise.all([drawings('catppuccin', '1.2.17'), drawings('material-icon-theme', '1.2.79')])

// The soft set draws with Catppuccin's own colours. Named by hue, each one becomes the same hue of the theme on screen.
const HUES = {
  '#cad3f5': 'var(--muted-foreground)',
  '#8087a2': 'var(--muted-foreground)',
  '#ed8796': 'var(--c-red)',
  '#ee99a0': 'var(--c-red)',
  '#f5a97f': 'var(--c-orange)',
  '#eed49f': 'var(--c-amber)',
  '#df8e1d': 'var(--c-amber)',
  '#a6da95': 'var(--c-green)',
  '#8bd5ca': 'var(--c-teal)',
  '#91d7e3': 'var(--c-teal)',
  '#7dc4e4': 'var(--c-blue)',
  '#8aadf4': 'var(--c-blue)',
  '#c6a0f6': 'var(--c-purple)',
  '#b7bdf8': 'var(--c-purple)',
  '#f5bde6': 'var(--c-pink)',
  '#f4dbd6': 'var(--c-pink)',
  '#f0c6c6': 'var(--c-pink)',
}
const tinted = (body) => body.replace(/#[0-9a-f]{3,6}\b/gi, (hex) => HUES[hex.toLowerCase()] ?? 'var(--muted-foreground)')

const missing = []
function draw(kinds) {
  return Object.fromEntries(
    Object.entries(kinds).map(([kind, [softName, materialName]]) => {
      const a = soft[softName]
      const b = material[materialName]
      if (!a) missing.push(`Soft ${softName}`)
      if (!b) missing.push(`Material ${materialName}`)
      return [kind, { soft: tinted(a?.body ?? ''), material: b?.body ?? '', size: b?.width ?? 16 }]
    }),
  )
}

const result = { files: draw(FILE_KINDS), folders: draw(FOLDER_KINDS) }
if (missing.length) {
  console.error(`Not in the sets: ${missing.join(', ')}`)
  process.exit(1)
}
writeFileSync(OUT, `${JSON.stringify(result)}\n`)
