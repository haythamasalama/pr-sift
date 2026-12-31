import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { useAppearance } from '../../../src/features/appearance/useAppearance'
import FileIcon from '../../../src/features/icons/FileIcon.vue'
import drawings from '../../../src/features/icons/drawings.json'
import { FILE_KINDS, FOLDER_KINDS, fileKind, folderKind } from '../../../src/features/icons/names'
import { installChrome } from '../../helpers/chrome'

describe('fileKind', () => {
  it.each([
    ['app/Cart/Cart.php', 'php'],
    ['resources/views/cart.blade.php', 'laravel'],
    ['src/api.d.ts', 'typescriptDef'],
    ['src/api.test.ts', 'typescriptTest'],
    ['src/main.go', 'go'],
    ['vite.config.ts', 'vite'],
    ['packages/ui/package.json', 'package'],
    ['data.json', 'json'],
    ['.env.example', 'env'],
    ['docs/README.md', 'readme'],
    ['docs/cart.md', 'markdown'],
    ['Dockerfile', 'docker'],
    ['LICENSE', 'license'],
    ['PHOTO.PNG', 'image'],
    ['notes.unknown', 'file'],
    ['bin', 'file'],
  ])('knows %s', (path, kind) => expect(fileKind(path)).toBe(kind))
})

describe('folderKind', () => {
  it.each([
    ['Controllers', 'controllers'],
    ['.github/workflows', 'workflows'],
    ['database/migrations', 'database'],
    ['src/Domain/Billing', 'core'],
    ['Billing', 'folder'],
    ['', 'folder'],
  ])('knows %s', (name, kind) => expect(folderKind(name)).toBe(kind))
})

describe('the drawings', () => {
  it('cover every kind in both sets, and the soft ones only use colours of the theme', () => {
    expect(Object.keys(drawings.files)).toEqual(Object.keys(FILE_KINDS))
    expect(Object.keys(drawings.folders)).toEqual(Object.keys(FOLDER_KINDS))
    for (const { soft, material } of [...Object.values(drawings.files), ...Object.values(drawings.folders)]) {
      expect(soft).toContain('var(--')
      expect(soft).not.toMatch(/#[0-9a-f]{3}/i)
      expect(material).not.toBe('')
      expect(soft + material).not.toMatch(/<script|<style|\son\w+=|https?:/i)
    }
  })
})

describe('FileIcon', () => {
  afterEach(() => useAppearance().setFileIcons('soft'))

  it('draws the picked set, and lucide’s grey icon for Plain', async () => {
    installChrome()
    const wrapper = mount(FileIcon, { props: { path: 'Cart.php' } })
    // The row keeps its shape until the drawings are here.
    expect(wrapper.find('span.size-4').exists()).toBe(true)
    await flushPromises()
    await expect.poll(() => wrapper.html()).toContain('var(--c-')
    void useAppearance().setFileIcons('material')
    await flushPromises()
    expect(wrapper.html()).toContain('fill="#')
    void useAppearance().setFileIcons('plain')
    await flushPromises()
    expect(wrapper.find('svg').classes()).toContain('text-muted-foreground')
  })
})
