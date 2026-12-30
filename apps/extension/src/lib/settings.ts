import { computed, type Ref } from 'vue'
import { DEFAULT_REMOVED_CO_AUTHORS } from '@pr-sift/core'
import { storageGet, storageSet } from './extension'
import type { Settings } from './types'

export const DEFAULTS: Settings = {
  presets: [],
  hide: ['**/*.lock', '**/package-lock.json', '**/pnpm-lock.yaml', '**/*.min.js', '**/*.min.css', '**/*.map'],
  hideStatuses: [],
  customExtensions: [],
  hiddenTypes: [],
  reviewMode: true,
  autoOpen: false,
  diffView: 'unified',
  sidebarWidth: 292,
  theme: 'system',
  themeStyle: 'prsift',
  codeTheme: 'github',
  fileIcons: 'soft',
  tabPlace: 'top',
  uiScale: 100,
  codeSize: 12,
  treeIndent: 6,
  treeGuides: true,
  mergeMethod: 'squash',
  leaveOutCoAuthors: true,
  removedCoAuthors: DEFAULT_REMOVED_CO_AUTHORS,
  keptCoAuthors: [],
  showResolved: false,
  sidebarCollapsed: false,
  assistantAccess: false,
  assistant: 'claude-code',
}

export async function getSettings(): Promise<Settings> {
  const settings = await storageGet<Partial<Settings>>('settings')
  return { ...DEFAULTS, ...(settings ?? {}) }
}

let writing = Promise.resolve()
const sameContext = new Set<(settings: Settings) => void>()
// Values chosen here that are not stored yet. An answer about an older write must not bring back what they replaced.
const unsaved = new Map<keyof Settings, { value: unknown }>()
const withUnsaved = (settings: Settings): Settings => ({
  ...settings,
  ...Object.fromEntries([...unsaved].map(([key, { value }]) => [key, value])),
})

export function saveSetting<K extends keyof Settings>(key: K, value: Settings[K]): Promise<void> {
  const entry = { value }
  unsaved.set(key, entry)
  writing = writing
    .then(async () => {
      const settings = { ...(await storageGet<Partial<Settings>>('settings')), [key]: value }
      await storageSet({ settings })
      for (const callback of sameContext) callback(withUnsaved({ ...DEFAULTS, ...settings }))
    })
    .finally(() => {
      if (unsaved.get(key) === entry) unsaved.delete(key)
    })
  return writing
}

/**
 * One setting as a ref. Only setting it here saves it: a change that comes from storage is shown but never written back,
 * or two quick changes would keep answering each other forever.
 */
export function settingRef<K extends keyof Settings>(settings: Ref<Settings>, key: K) {
  return computed<Settings[K]>({
    get: () => settings.value[key],
    set: (value) => {
      if (value === settings.value[key]) return
      settings.value = { ...settings.value, [key]: value }
      void saveSetting(key, value)
    },
  })
}

// The storage change event can come late, so the review and the settings sheet in the same page hear each write right away.
export function onSettingsChange(callback: (settings: Settings) => void): () => void {
  sameContext.add(callback)
  const stopSameContext = () => sameContext.delete(callback)
  // Reads the stored value again, because a late event can carry one that was already replaced.
  const reload = async () => {
    const settings = await getSettings()
    if (sameContext.has(callback)) callback(withUnsaved(settings))
  }
  try {
    const listener = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'local' && changes.settings) void reload()
    }
    chrome.storage?.onChanged?.addListener(listener)
    return () => {
      stopSameContext()
      chrome.storage?.onChanged?.removeListener(listener)
    }
  } catch {
    return stopSameContext
  }
}
