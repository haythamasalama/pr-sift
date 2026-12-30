export interface SampleFile {
  path: string
  /** The words on its chip, as in the review's Types row. */
  type: string
}

const file = (path: string): SampleFile => ({ path, type: path.slice(path.lastIndexOf('.')) })

// A small pull request in several languages, so everyone sees one of theirs. The noise is what most people skip.
export const SAMPLE_FILES: readonly SampleFile[] = [
  'src/checkout.ts',
  'src/cart.ts',
  'src/total.ts',
  'api/orders.py',
  'api/refunds.py',
  'app/Order.php',
  'app/Invoice.php',
  'lang/ar.json',
  'lang/de.json',
  'lang/en.json',
  'lang/es.json',
  'lang/fr.json',
  'lang/tr.json',
  'tests/cart.ts',
  'tests/checkout.ts',
  'tests/orders.py',
  'tests/Order.php',
  'tests/refunds.py',
].map(file)

export interface SampleFilter {
  /** Only these types, or every type when empty. */
  only: readonly string[]
  hiddenTypes: readonly string[]
  hiddenFolders: readonly string[]
}

export const NO_FILTER: SampleFilter = { only: [], hiddenTypes: [], hiddenFolders: [] }

export const folderOf = (path: string) => path.slice(0, path.indexOf('/'))

const toggled = (list: readonly string[], value: string) =>
  list.includes(value) ? list.filter((item) => item !== value) : [...list, value]

/** The same as in the review: a click shows only that type, and with Shift it hides it. */
export function pressType(filter: SampleFilter, type: string, hide: boolean): SampleFilter {
  if (hide) return { ...filter, only: filter.only.filter((t) => t !== type), hiddenTypes: toggled(filter.hiddenTypes, type) }
  return { ...filter, only: toggled(filter.only, type), hiddenTypes: filter.hiddenTypes.filter((t) => t !== type) }
}

export const hideFolder = (filter: SampleFilter, folder: string): SampleFilter => ({
  ...filter,
  hiddenFolders: toggled(filter.hiddenFolders, folder),
})

export function filterFiles(filter: SampleFilter): SampleFile[] {
  return SAMPLE_FILES.filter(
    ({ path, type }) =>
      (!filter.only.length || filter.only.includes(type)) &&
      !filter.hiddenTypes.includes(type) &&
      !filter.hiddenFolders.includes(folderOf(path)),
  )
}
