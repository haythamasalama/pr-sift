<script setup lang="ts">
import { computed, nextTick, type Component, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { ChevronRight, CircleCheck, Monitor, Moon, RotateCcw, Settings2, Sun } from '@lucide/vue'
import { DEFAULT_REMOVED_CO_AUTHORS } from '@pr-sift/core'
import { matcher } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { FieldLabel } from '@/components/ui/field'
import { Switch } from '@/components/ui/switch'
import GithubMark from '../../components/GithubMark.vue'
import type { PrFile, ThemeMode } from '../../lib/types'
import { CODE_SIZES, FILE_ICONS, UI_SCALES, useAppearance } from '../appearance/useAppearance'
import FileIcon from '../icons/FileIcon.vue'
import SizeStepper from './SizeStepper.vue'
import { DEFAULTS } from '../../lib/settings'
import AboutSection from './AboutSection.vue'
import AssistantSection from './AssistantSection.vue'
import BackupRow from './BackupRow.vue'
import ConnectionRow from './ConnectionRow.vue'
import PatternList from './PatternList.vue'
import SavedFiltersSection from './SavedFiltersSection.vue'
import SettingsGroup from './SettingsGroup.vue'
import SettingsRow from './SettingsRow.vue'
import SettingsSection from './SettingsSection.vue'
import AppearancePreview from './AppearancePreview.vue'
import CodeThemeSelect from './CodeThemeSelect.vue'
import SegmentedControl from './SegmentedControl.vue'
import ThemeSelect from './ThemeSelect.vue'
import TreePreview from './TreePreview.vue'
import { TAB_OF, sectionElementId, type SettingsSectionId, type SettingsTab } from './sections'
import { useSettingsState } from './useSettingsState'

const STATUSES = [
  { value: 'added', label: 'Added' },
  { value: 'modified', label: 'Modified' },
  { value: 'removed', label: 'Deleted' },
  { value: 'renamed', label: 'Renamed' },
]

const MODES: { value: ThemeMode; label: string; icon: Component }[] = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
]

const TREE_INDENTS = [0, 2, 4, 6, 8, 10, 12, 16, 20, 24]

const { section, files, layout = 'tabs' } = defineProps<{ section?: SettingsSectionId; files?: PrFile[]; layout?: 'tabs' | 'page' }>()
const tab = defineModel<SettingsTab>('tab', { default: 'general' })
if (section) tab.value = TAB_OF[section]
const shows = (id: SettingsTab) => layout === 'page' || tab.value === id

const {
  theme,
  setTheme,
  themeStyle,
  setThemeStyle,
  codeTheme,
  setCodeTheme,
  fileIcons,
  setFileIcons,
  dark,
  uiScale,
  setUiScale,
  codeSize,
  setCodeSize,
} = useAppearance()
const { settings, load, update, reset } = useSettingsState()
const root = useTemplateRef<HTMLElement>('root')
const confirmReset = shallowRef(false)
const notice = shallowRef('')
let resetTimer: ReturnType<typeof setTimeout> | undefined

const appearanceIsDefault = computed(
  () =>
    theme.value === DEFAULTS.theme &&
    themeStyle.value === DEFAULTS.themeStyle &&
    codeTheme.value === DEFAULTS.codeTheme &&
    fileIcons.value === DEFAULTS.fileIcons &&
    uiScale.value === DEFAULTS.uiScale &&
    codeSize.value === DEFAULTS.codeSize &&
    settings.value.treeIndent === DEFAULTS.treeIndent &&
    settings.value.treeGuides === DEFAULTS.treeGuides,
)

function resetAppearance() {
  setTheme(DEFAULTS.theme)
  setThemeStyle(DEFAULTS.themeStyle)
  setCodeTheme(DEFAULTS.codeTheme)
  setFileIcons(DEFAULTS.fileIcons)
  setUiScale(DEFAULTS.uiScale)
  setCodeSize(DEFAULTS.codeSize)
  update('treeIndent', DEFAULTS.treeIndent)
  update('treeGuides', DEFAULTS.treeGuides)
}

const coAuthorSummary = computed(() => {
  const list = settings.value.removedCoAuthors
  const isDefault = list.length === DEFAULT_REMOVED_CO_AUTHORS.length && list.every((p, i) => p === DEFAULT_REMOVED_CO_AUTHORS[i])
  if (isDefault) return 'Claude, ChatGPT, Gemini, Copilot and other AI tools start unchecked when you squash.'
  return `${list.length} name${list.length === 1 ? '' : 's'} or email${list.length === 1 ? '' : 's'} on your list start unchecked when you squash.`
})

const hiddenSummary = computed(() => {
  if (!files) return 'Kept out of the list until you turn on Hidden in the review.'
  const byPath = matcher(settings.value.hide)
  const count = files.filter((f) => byPath(f.filename) || settings.value.hideStatuses.includes(f.status)).length
  return `Hides ${count} file${count === 1 ? '' : 's'} in this pull request until you turn on Hidden.`
})

function toggleStatus(status: string, on: boolean) {
  const current = settings.value.hideStatuses.filter((s) => s !== status)
  void update('hideStatuses', on ? [...current, status] : current)
}

async function resetAll() {
  clearTimeout(resetTimer)
  if (!confirmReset.value) {
    confirmReset.value = true
    resetTimer = setTimeout(() => (confirmReset.value = false), 3000)
    return
  }
  confirmReset.value = false
  await reset()
  notice.value = 'Settings reset to defaults'
  resetTimer = setTimeout(() => (notice.value = ''), 3000)
}

async function scrollToSection(id: SettingsSectionId) {
  tab.value = TAB_OF[id]
  await nextTick()
  const target = root.value?.querySelector<HTMLElement>(`#${sectionElementId(id)}`)
  if (!target) return
  target.scrollIntoView({ block: 'start' })
  target.querySelector<HTMLElement>('h2, h3')?.focus({ preventScroll: true })
}

watch(
  () => section,
  (id) => id && scrollToSection(id),
)

let settleTimer: ReturnType<typeof setTimeout> | undefined

onMounted(async () => {
  await load()
  await nextTick()
  if (!section) return
  void scrollToSection(section)
  // The connection row grows once GitHub answers, which can push the group below it down.
  settleTimer = setTimeout(() => void scrollToSection(section), 400)
})
onBeforeUnmount(() => {
  clearTimeout(resetTimer)
  clearTimeout(settleTimer)
})

defineExpose({ scrollToSection })
</script>

<template>
  <div ref="root" class="flex flex-col" :class="layout === 'page' ? 'gap-6' : 'gap-3'">
    <SettingsSection
      v-show="shows('general')"
      id="general"
      :framed="layout === 'page'"
      :headless="layout === 'tabs'"
      title="General"
      description="Your GitHub account, and how PR Sift opens and merges."
    >
      <template #icon><Settings2 class="size-6" /></template>
      <SettingsGroup id="token" title="GitHub">
        <template #icon><GithubMark class="size-4" /></template>
        <ConnectionRow :token-entry="layout === 'page'" />
      </SettingsGroup>
      <SettingsRow
        label="Open PR Sift automatically"
        description="Pull requests and their list open straight in PR Sift. Close it to see GitHub's page."
        control-id="settings-auto-open"
      >
        <Switch id="settings-auto-open" :model-value="settings.autoOpen" @update:model-value="(v) => update('autoOpen', v)" />
      </SettingsRow>
      <SettingsGroup id="merging" title="Merging" hide-title>
        <SettingsRow label="Leave out AI co-authors" :description="coAuthorSummary" control-id="settings-leave-out">
          <Switch
            id="settings-leave-out"
            :model-value="settings.leaveOutCoAuthors"
            @update:model-value="(v) => update('leaveOutCoAuthors', v)"
          />
        </SettingsRow>
        <Collapsible v-if="settings.leaveOutCoAuthors" :default-open="section === 'merging'" class="-mt-1 pb-3">
          <CollapsibleTrigger as-child>
            <Button variant="ghost" size="xs" class="group w-fit px-1 text-muted-foreground">
              <ChevronRight class="transition-transform group-data-[state=open]:rotate-90" /> Edit the list
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent class="pt-2">
            <PatternList
              :model-value="settings.removedCoAuthors"
              label="co-authors to leave out"
              placeholder="Name or email, such as bot@example.com"
              @update:model-value="(v) => update('removedCoAuthors', v)"
            />
          </CollapsibleContent>
        </Collapsible>
      </SettingsGroup>
    </SettingsSection>

    <SettingsSection
      v-show="shows('appearance')"
      id="appearance"
      :framed="layout === 'page'"
      :headless="layout === 'tabs'"
      title="Appearance"
      description="Applies right away, here and in the review."
      area="all"
    >
      <SettingsRow label="Mode">
        <SegmentedControl
          :model-value="theme"
          :options="MODES"
          name="settings-theme"
          label="Mode"
          class="w-60 *:flex-1"
          @update:model-value="setTheme"
        />
      </SettingsRow>
      <SettingsRow id="settings-section-style" data-section="style" label="Theme">
        <ThemeSelect :model-value="themeStyle" :dark="dark" @update:model-value="setThemeStyle" />
      </SettingsRow>
      <SettingsRow id="settings-section-code-colors" data-section="code-colors" label="Code colors">
        <CodeThemeSelect :model-value="codeTheme" @update:model-value="setCodeTheme" />
      </SettingsRow>
      <SettingsRow id="settings-section-file-icons" data-section="file-icons" label="File icons">
        <SegmentedControl
          :model-value="fileIcons"
          :options="FILE_ICONS"
          name="settings-file-icons"
          label="File icons"
          class="w-60 *:flex-1"
          @update:model-value="setFileIcons"
        >
          <template #icon="{ value }"><FileIcon path="app.ts" :set="value" /></template>
        </SegmentedControl>
      </SettingsRow>
      <SettingsRow id="settings-section-ui-size" data-section="ui-size" label="Interface size">
        <SizeStepper :model-value="uiScale" :stops="UI_SCALES" unit="%" label="Interface size" @update:model-value="setUiScale" />
      </SettingsRow>
      <SettingsRow id="settings-section-code-size" data-section="code-size" label="Code size">
        <SizeStepper :model-value="codeSize" :stops="CODE_SIZES" unit=" px" label="Code size" @update:model-value="setCodeSize" />
      </SettingsRow>
      <SettingsRow id="settings-section-tree" data-section="tree" label="Folder indent">
        <SizeStepper
          :model-value="settings.treeIndent"
          :stops="TREE_INDENTS"
          unit=" px"
          label="Folder indent"
          @update:model-value="(v) => update('treeIndent', v)"
        />
      </SettingsRow>
      <SettingsRow label="Guide lines" control-id="settings-tree-guides">
        <Switch id="settings-tree-guides" :model-value="settings.treeGuides" @update:model-value="(v) => update('treeGuides', v)" />
      </SettingsRow>
      <div class="flex flex-col gap-2 pt-5 pb-1">
        <div class="grid grid-cols-[minmax(0,11rem)_minmax(0,1fr)] overflow-hidden rounded-lg border">
          <div class="border-r bg-muted/40"><TreePreview bare :indent="settings.treeIndent" :guides="settings.treeGuides" /></div>
          <AppearancePreview bare />
        </div>
        <div class="flex justify-end">
          <Button
            variant="ghost"
            size="icon-sm"
            class="text-muted-foreground hover:text-foreground"
            title="Reset appearance"
            aria-label="Reset appearance"
            :disabled="appearanceIsDefault"
            @click="resetAppearance"
          >
            <RotateCcw />
          </Button>
        </div>
      </div>
    </SettingsSection>

    <SettingsSection
      v-show="shows('files')"
      id="files"
      :framed="layout === 'page'"
      :headless="layout === 'tabs'"
      title="Filters"
      description="Your own filters, and what every review leaves out."
      area="sidebar"
    >
      <SavedFiltersSection :model-value="settings.presets" :files="files" @update:model-value="(v) => update('presets', v)" />
      <SettingsGroup id="hidden" title="Always hidden" :description="hiddenSummary">
        <PatternList
          :model-value="settings.hide"
          label="hidden paths"
          placeholder="Add a path, like **/*.snap"
          @update:model-value="(v) => update('hide', v)"
        />
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span class="text-xs text-muted-foreground">Also hide</span>
          <div v-for="s in STATUSES" :key="s.value" class="flex items-center gap-1.5">
            <Checkbox
              :id="`settings-status-${s.value}`"
              :model-value="settings.hideStatuses.includes(s.value)"
              @update:model-value="(v) => toggleStatus(s.value, v === true)"
            />
            <FieldLabel :for="`settings-status-${s.value}`" class="text-xs font-normal">{{ s.label }}</FieldLabel>
          </div>
        </div>
      </SettingsGroup>
    </SettingsSection>

    <AssistantSection
      v-show="shows('ai')"
      :framed="layout === 'page'"
      :model-value="settings.assistantAccess"
      @update:model-value="(v) => update('assistantAccess', v)"
    />

    <AboutSection v-show="shows('about')" :framed="layout === 'page'">
      <BackupRow />
      <SettingsRow label="Reset settings">
        <template #description>
          <span aria-live="polite" class="inline-flex items-center gap-1.5">
            <template v-if="notice"><CircleCheck class="size-3.5 text-success-fg" /> {{ notice }}</template>
            <template v-else>Your token, notes and viewed files stay.</template>
          </span>
        </template>
        <Button :variant="confirmReset ? 'destructive' : 'outline'" size="sm" @click="resetAll">
          <RotateCcw /> {{ confirmReset ? 'Click again to reset' : 'Reset' }}
        </Button>
      </SettingsRow>
    </AboutSection>
  </div>
</template>
