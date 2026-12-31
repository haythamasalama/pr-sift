<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import type { PrFile } from '../../lib/types'
import AppearanceSection from './AppearanceSection.vue'
import AssistantSection from './AssistantSection.vue'
import GeneralSection from './GeneralSection.vue'
import HiddenSection from './HiddenSection.vue'
import SavedFiltersSection from './SavedFiltersSection.vue'
import SettingsSection from './SettingsSection.vue'
import { TAB_OF, sectionElementId, type SettingsSectionId, type SettingsTab } from './sections'
import { useSettingsState } from './useSettingsState'

const { section, files, layout = 'tabs' } = defineProps<{ section?: SettingsSectionId; files?: PrFile[]; layout?: 'tabs' | 'page' }>()
const tab = defineModel<SettingsTab>('tab', { default: 'general' })
if (section) tab.value = TAB_OF[section]
const page = layout === 'page'
const shows = (id: SettingsTab) => tab.value === id

const { settings, load, update, reset } = useSettingsState()
const loaded = shallowRef(false)
const root = useTemplateRef<HTMLElement>('root')
const look = useTemplateRef<InstanceType<typeof AppearanceSection>>('look')
const appearanceIsDefault = computed(() => look.value?.isDefault ?? true)
const resetAppearance = () => look.value?.reset()

async function scrollToSection(id: SettingsSectionId) {
  tab.value = TAB_OF[id]
  await nextTick()
  const target = root.value?.querySelector<HTMLElement>(`#${sectionElementId(id)}`)
  if (!target) return
  // A group of cards has no box of its own, so its name is what is scrolled to.
  const name = target.querySelector<HTMLElement>('h2, h3')
  // On the page a part starts right under the bar, so only what is further down in it is scrolled to.
  if (!page || TAB_OF[id] !== id) (name ?? target).scrollIntoView({ block: 'start' })
  ;(name ?? target).focus({ preventScroll: true })
}

watch(
  () => section,
  (id) => id && scrollToSection(id),
)

let settleTimer: ReturnType<typeof setTimeout> | undefined

onMounted(async () => {
  await load()
  loaded.value = true
  await nextTick()
  if (!section) return
  void scrollToSection(section)
  // The account can grow once GitHub answers, which can push what is below it down.
  settleTimer = setTimeout(() => void scrollToSection(section), 400)
})
onBeforeUnmount(() => clearTimeout(settleTimer))

defineExpose({ scrollToSection, appearanceIsDefault, resetAppearance })
</script>

<template>
  <div ref="root">
    <GeneralSection
      v-show="shows('general')"
      :page="page"
      :settings="settings"
      :list-open="section === 'merging'"
      :reset="reset"
      :auto-open="settings.autoOpen"
      :leave-out="settings.leaveOutCoAuthors"
      :co-authors="settings.removedCoAuthors"
      @update:auto-open="(v) => update('autoOpen', v)"
      @update:leave-out="(v) => update('leaveOutCoAuthors', v)"
      @update:co-authors="(v) => update('removedCoAuthors', v)"
    >
      <slot name="start" />
    </GeneralSection>

    <AppearanceSection
      v-show="shows('appearance')"
      ref="look"
      :page="page"
      :indent="settings.treeIndent"
      :guides="settings.treeGuides"
      @update:indent="(v) => update('treeIndent', v)"
      @update:guides="(v) => update('treeGuides', v)"
    />

    <SettingsSection v-show="shows('files')" id="files" :page="page" title="Filters">
      <SavedFiltersSection
        :model-value="settings.presets"
        :files="files"
        :active="shows('files')"
        :loaded="loaded"
        @update:model-value="(v) => update('presets', v)"
      />
      <HiddenSection
        :files="files"
        :paths="settings.hide"
        :statuses="settings.hideStatuses"
        @update:paths="(v) => update('hide', v)"
        @update:statuses="(v) => update('hideStatuses', v)"
      />
    </SettingsSection>

    <AssistantSection
      v-show="shows('ai')"
      :page="page"
      :model-value="settings.assistantAccess"
      @update:model-value="(v) => update('assistantAccess', v)"
    />
  </div>
</template>
