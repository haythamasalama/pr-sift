<script setup lang="ts">
import { computed, nextTick, type Component, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { ChevronRight, CircleCheck, Monitor, Moon, RotateCcw, Sun } from '@lucide/vue'
import { DEFAULT_REMOVED_CO_AUTHORS } from '@pr-sift/core'
import { matcher } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { FieldLabel } from '@/components/ui/field'
import { Switch } from '@/components/ui/switch'
import GithubMark from '../../components/GithubMark.vue'
import type { PrFile, ThemeMode } from '../../lib/types'
import CodeThemeDots from '../appearance/CodeThemeDots.vue'
import ThemeSwatch from '../appearance/ThemeSwatch.vue'
import { CODE_THEMES, THEME_STYLES, useAppearance } from '../appearance/useAppearance'
import { DEFAULTS } from '../../lib/settings'
import AboutSection from './AboutSection.vue'
import AssistantSection from './AssistantSection.vue'
import BackupRow from './BackupRow.vue'
import ConnectionRow from './ConnectionRow.vue'
import LookPreview from './LookPreview.vue'
import PatternList from './PatternList.vue'
import SavedFiltersSection from './SavedFiltersSection.vue'
import SettingsGroup from './SettingsGroup.vue'
import SettingsRow from './SettingsRow.vue'
import SettingsSection from './SettingsSection.vue'
import SizeRows from './SizeRows.vue'
import ChoiceGrid from './ChoiceGrid.vue'
import CodeThemeSelect from './CodeThemeSelect.vue'
import SegmentedControl from './SegmentedControl.vue'
import ThemeSelect from './ThemeSelect.vue'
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

const { section, files, layout = 'tabs' } = defineProps<{ section?: SettingsSectionId; files?: PrFile[]; layout?: 'tabs' | 'page' }>()
const tab = defineModel<SettingsTab>('tab', { default: 'general' })
if (section) tab.value = TAB_OF[section]
const page = layout === 'page'
const shows = (id: SettingsTab) => tab.value === id

const { theme, setTheme, themeStyle, setThemeStyle, codeTheme, setCodeTheme, dark, uiScale, setUiScale, codeSize, setCodeSize } =
  useAppearance()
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
    uiScale.value === DEFAULTS.uiScale &&
    codeSize.value === DEFAULTS.codeSize &&
    settings.value.treeIndent === DEFAULTS.treeIndent &&
    settings.value.treeGuides === DEFAULTS.treeGuides,
)

function resetAppearance() {
  setTheme(DEFAULTS.theme)
  setThemeStyle(DEFAULTS.themeStyle)
  setCodeTheme(DEFAULTS.codeTheme)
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
  // On the page a section starts right under the bar, so only what is further down in it is scrolled to.
  if (!page || TAB_OF[id] !== id) target.scrollIntoView({ block: 'start' })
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
  <div ref="root" class="flex flex-col">
    <SettingsSection
      v-show="shows('general')"
      id="general"
      :page="page"
      title="General"
      description="Your GitHub account, and how PR Sift opens and merges."
    >
      <SettingsGroup id="token" title="GitHub">
        <template #icon><GithubMark class="size-4" /></template>
        <ConnectionRow :token-entry="page" />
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
      :page="page"
      title="Appearance"
      description="How reviews and lists look on GitHub."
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
      <!-- The page has the room to show every theme and colour at once. In the review they are menus. -->
      <template v-if="page">
        <SettingsGroup id="style" title="Theme">
          <ChoiceGrid :model-value="themeStyle" :options="THEME_STYLES" label="Theme" @update:model-value="setThemeStyle">
            <template #sample="{ value }"><ThemeSwatch :name="value" :dark="dark" /></template>
          </ChoiceGrid>
        </SettingsGroup>
        <SettingsGroup id="code-colors" title="Code colors">
          <ChoiceGrid :model-value="codeTheme" :options="CODE_THEMES" label="Code colors" @update:model-value="setCodeTheme">
            <template #sample="{ value }"><CodeThemeDots :name="value" /></template>
          </ChoiceGrid>
        </SettingsGroup>
        <SettingsGroup id="size" title="Size">
          <SizeRows
            :indent="settings.treeIndent"
            :guides="settings.treeGuides"
            @update:indent="(v) => update('treeIndent', v)"
            @update:guides="(v) => update('treeGuides', v)"
          />
        </SettingsGroup>
      </template>
      <template v-else>
        <SettingsRow id="settings-section-style" data-section="style" label="Theme">
          <ThemeSelect :model-value="themeStyle" :dark="dark" @update:model-value="setThemeStyle" />
        </SettingsRow>
        <SettingsRow id="settings-section-code-colors" data-section="code-colors" label="Code colors">
          <CodeThemeSelect :model-value="codeTheme" :dark="dark" @update:model-value="setCodeTheme" />
        </SettingsRow>
        <SizeRows
          :indent="settings.treeIndent"
          :guides="settings.treeGuides"
          @update:indent="(v) => update('treeIndent', v)"
          @update:guides="(v) => update('treeGuides', v)"
        />
      </template>
      <div class="flex flex-col gap-2 pt-5 pb-1">
        <slot name="look" :indent="settings.treeIndent" :guides="settings.treeGuides">
          <LookPreview class="rounded-lg border" :indent="settings.treeIndent" :guides="settings.treeGuides" />
        </slot>
        <Button
          variant="ghost"
          size="sm"
          class="self-end text-muted-foreground hover:text-foreground"
          :disabled="appearanceIsDefault"
          @click="resetAppearance"
        >
          <RotateCcw /> Reset appearance
        </Button>
      </div>
    </SettingsSection>

    <SettingsSection
      v-show="shows('files')"
      id="files"
      :page="page"
      title="Filters"
      description="Your own filters, and what every review leaves out."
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
      :page="page"
      :model-value="settings.assistantAccess"
      @update:model-value="(v) => update('assistantAccess', v)"
    />

    <AboutSection v-show="shows('about')" :page="page">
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
