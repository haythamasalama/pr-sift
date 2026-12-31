import { computed, shallowRef, type Ref } from 'vue'
import { FOLDER_CHIP, NOTES_CHIP, PRESET_CHIP, buildSmartScopes, extensionsOf, matcher, matchesChip, matchesScope } from '@pr-sift/core'
import { saveSetting } from '../../lib/settings'
import type { ExtChip, PrFile, Settings } from '../../lib/types'

/** Files changed since you viewed them, or new, after a push. */
export const UPDATED_CHIP = 'since:updated'

const STATUS_LABELS: Record<string, string> = { added: 'added', modified: 'modified', removed: 'deleted', renamed: 'renamed' }

export function useFileFilter(
  files: Ref<PrFile[]>,
  settings: Ref<Settings>,
  isViewed: (f: PrFile) => boolean,
  openNotes: Ref<ReadonlyMap<string, number>> = shallowRef(new Map<string, number>()),
  isUpdated: Ref<(f: PrFile) => boolean> = shallowRef(() => false),
) {
  const matches = (f: PrFile, key: string) => (key === UPDATED_CHIP ? isUpdated.value(f) : matchesChip(f, key, openNotes.value))

  const presetName = shallowRef('')
  const scopes = shallowRef<string[]>([])
  const query = shallowRef('')
  const showHidden = shallowRef(false)
  const reviewMode = shallowRef(true)
  const shownOnly = shallowRef<string[]>([])
  const alwaysHidden = shallowRef<string[]>([])
  /** Files picked by name, viewed and hidden ones too. */
  const onlyFiles = shallowRef<ReadonlySet<string> | null>(null)

  const activePreset = computed(() => settings.value.presets.find((p) => p.name === presetName.value))

  const presetFiles = computed(() => {
    const inPreset = activePreset.value ? matcher(activePreset.value.include) : () => true
    const q = query.value.trim().toLowerCase()
    const matchesQuery = (name: string) => !q || (q.startsWith('.') ? name.toLowerCase().endsWith(q) : name.toLowerCase().includes(q))
    const picked = (name: string) => onlyFiles.value?.has(name) ?? true
    return files.value.filter((f) => picked(f.filename) && inPreset(f.filename) && matchesQuery(f.filename))
  })

  const stateOf = (key: string): ExtChip['state'] =>
    shownOnly.value.includes(key) ? 'include' : alwaysHidden.value.includes(key) ? 'exclude' : undefined

  const hiddenPresets = computed(() => alwaysHidden.value.filter((k) => k.startsWith(PRESET_CHIP)).map((k) => k.slice(PRESET_CHIP.length)))

  const chips = computed<ExtChip[]>(() => {
    const custom = settings.value.customExtensions
    const counts = new Map<string, number>()
    for (const f of presetFiles.value) {
      for (const ext of extensionsOf(f.filename, custom)) counts.set(ext, (counts.get(ext) ?? 0) + 1)
    }
    const active = [...shownOnly.value, ...alwaysHidden.value]
    for (const c of [...custom, ...active.filter((k) => !k.includes(':'))]) if (!counts.has(c)) counts.set(c, 0)
    const extChips = [...counts]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([ext, count]) => ({ ext, label: ext, count, state: stateOf(ext), custom: custom.includes(ext) }))
    const statusChips = Object.keys(STATUS_LABELS)
      .map((status) => ({
        ext: 'status:' + status,
        label: STATUS_LABELS[status]!,
        count: presetFiles.value.filter((f) => f.status === status).length,
        state: stateOf('status:' + status),
        custom: false,
      }))
      .filter((c) => c.count > 0 || c.state)
    const folderChips = [...new Set(active.filter((k) => k.startsWith(FOLDER_CHIP)))].map((key) => ({
      ext: key,
      label: key.slice(FOLDER_CHIP.length),
      count: presetFiles.value.filter((f) => matchesChip(f, key)).length,
      state: stateOf(key),
      custom: false,
    }))
    const notesChip = {
      ext: NOTES_CHIP,
      label: 'Notes',
      // Every note of the pull request, so the button is there and says the same whichever saved filter is chosen.
      count: files.value.reduce((sum, f) => sum + (openNotes.value.get(f.filename) ?? 0), 0),
      state: stateOf(NOTES_CHIP),
      custom: false,
    }
    const updatedChip = {
      ext: UPDATED_CHIP,
      label: 'changed',
      count: presetFiles.value.filter((f) => isUpdated.value(f)).length,
      state: stateOf(UPDATED_CHIP),
      custom: false,
    }
    return [
      ...extChips,
      ...(updatedChip.count > 0 || updatedChip.state ? [updatedChip] : []),
      ...statusChips,
      ...folderChips,
      ...(notesChip.count > 0 || notesChip.state ? [notesChip] : []),
    ]
  })

  const shownGroups = computed(() => {
    const groups = new Map<string, string[]>()
    for (const key of shownOnly.value) {
      const group = key.includes(':') ? key.slice(0, key.indexOf(':')) : 'type'
      groups.set(group, [...(groups.get(group) ?? []), key])
    }
    return [...groups.values()]
  })

  const inHiddenPreset = computed(() => {
    const patterns = settings.value.presets.filter((p) => hiddenPresets.value.includes(p.name)).flatMap((p) => p.include)
    return patterns.length ? matcher(patterns) : () => false
  })

  const byChip = computed(() =>
    presetFiles.value.filter((f) => {
      if (inHiddenPreset.value(f.filename)) return false
      if (alwaysHidden.value.some((k) => !k.startsWith(PRESET_CHIP) && matches(f, k))) return false
      return shownGroups.value.every((keys) => keys.some((k) => matches(f, k)))
    }),
  )

  const hiddenByRules = computed(() => {
    const byGlob = matcher(settings.value.hide)
    const statuses = new Set(settings.value.hideStatuses)
    const presetShowsHidden = activePreset.value?.includeHidden ?? false
    return (f: PrFile) => !presetShowsHidden && (byGlob(f.filename) || statuses.has(f.status))
  })

  const isHidden = computed(() => (f: PrFile) => !onlyFiles.value && !shownOnly.value.some((k) => matches(f, k)) && hiddenByRules.value(f))

  const hiddenCount = computed(() => byChip.value.filter(isHidden.value).length)
  const candidates = computed(() => (showHidden.value ? byChip.value : byChip.value.filter((f) => !isHidden.value(f))))
  const inScopeKeys = (f: PrFile) => scopes.value.some((k) => matchesScope(f.filename, k))
  const pool = computed(() =>
    reviewMode.value && !onlyFiles.value && !shownOnly.value.includes(NOTES_CHIP)
      ? candidates.value.filter((f) => !isViewed(f))
      : candidates.value,
  )
  const inScope = computed(() => (scopes.value.length ? pool.value.filter(inScopeKeys) : pool.value))
  const scopedAll = computed(() => (scopes.value.length ? candidates.value.filter(inScopeKeys) : candidates.value))
  const viewedInView = computed(() => scopedAll.value.filter(isViewed))
  const count = (list: PrFile[]) => {
    const done = list.filter(isViewed).length
    return { total: list.length, done, left: list.length - done }
  }
  /** Progress of the files the current filters show (types, statuses, folders, saved views, search), viewed ones included. */
  const progress = computed(() => count(scopedAll.value))
  /** Progress of the whole pull request, ignoring filters. */
  const overallProgress = computed(() => count(showHidden.value ? files.value : files.value.filter((f) => !hiddenByRules.value(f))))

  const smart = computed(() => buildSmartScopes(pool.value))
  const selectedFolder = computed(() =>
    scopes.value.length === 1 && scopes.value[0]!.startsWith('path:') ? scopes.value[0]!.slice(5) : '',
  )

  /** How many files each saved filter holds, and all of them under ''. */
  const presetCounts = computed(() => {
    const byRules = matcher(settings.value.hide)
    const statuses = new Set(settings.value.hideStatuses)
    const shown = files.value.filter((f) => showHidden.value || !(byRules(f.filename) || statuses.has(f.status)))
    const counts = new Map([['', shown.length]])
    for (const preset of settings.value.presets) {
      const inPreset = matcher(preset.include)
      counts.set(preset.name, (preset.includeHidden ? files.value : shown).filter((f) => inPreset(f.filename)).length)
    }
    return counts
  })

  const filtersActive = computed(
    () =>
      shownOnly.value.length > 0 ||
      alwaysHidden.value.length > 0 ||
      scopes.value.length > 0 ||
      query.value.trim().length > 0 ||
      presetName.value !== '' ||
      onlyFiles.value !== null ||
      showHidden.value,
  )

  const without = (list: string[], key: string) => list.filter((k) => k !== key)

  function toggleChip(key: string, hide = false) {
    if (hide) {
      shownOnly.value = without(shownOnly.value, key)
      alwaysHidden.value = alwaysHidden.value.includes(key) ? without(alwaysHidden.value, key) : [...alwaysHidden.value, key]
      return saveSetting('hiddenTypes', alwaysHidden.value)
    }
    const wasHidden = alwaysHidden.value.includes(key)
    if (wasHidden) alwaysHidden.value = without(alwaysHidden.value, key)
    // The notes of the pull request are counted whatever is chosen, so where the saved filter has none it steps aside.
    if (key === NOTES_CHIP && !presetFiles.value.some((f) => matches(f, key))) presetName.value = ''
    shownOnly.value = shownOnly.value.includes(key) || wasHidden ? without(shownOnly.value, key) : [...shownOnly.value, key]
    return wasHidden ? saveSetting('hiddenTypes', alwaysHidden.value) : Promise.resolve()
  }

  const loadHiddenTypes = (keys: string[]) => (alwaysHidden.value = [...keys])

  function resetFilters(options: { persist?: boolean; keepHidden?: boolean } = {}) {
    shownOnly.value = []
    scopes.value = []
    query.value = ''
    presetName.value = ''
    showHidden.value = false
    onlyFiles.value = null
    if (options.keepHidden) return Promise.resolve()
    alwaysHidden.value = []
    return options.persist === false ? Promise.resolve() : saveSetting('hiddenTypes', [])
  }

  function toggleScope(key: string) {
    scopes.value = scopes.value.includes(key) ? scopes.value.filter((k) => k !== key) : [...scopes.value, key]
  }

  const setScopes = (keys: string[]) => (scopes.value = keys)
  function togglePreset(name: string) {
    if (hiddenPresets.value.includes(name)) return toggleChip(PRESET_CHIP + name, true)
    presetName.value = presetName.value === name ? '' : name
  }

  function hidePreset(name: string) {
    if (presetName.value === name) presetName.value = ''
    return toggleChip(PRESET_CHIP + name, true)
  }

  return {
    activePreset,
    query,
    scopes,
    showHidden,
    reviewMode,
    onlyFiles,
    chips,
    hiddenCount,
    candidates,
    pool,
    inScope,
    viewedInView,
    progress,
    overallProgress,
    smart,
    selectedFolder,
    filtersActive,
    toggleChip,
    loadHiddenTypes,
    resetFilters,
    toggleScope,
    setScopes,
    togglePreset,
    presetCounts,
    hiddenPresets,
    hidePreset,
  }
}
