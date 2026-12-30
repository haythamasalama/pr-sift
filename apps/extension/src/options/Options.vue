<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, provide, shallowRef, useTemplateRef } from 'vue'
import { Info, ListFilter, Palette, Settings2 } from '@lucide/vue'
import McpMark from '../components/McpMark.vue'
import OwnPageTop from '../components/OwnPageTop.vue'
import ThemeTiles from '../features/appearance/ThemeTiles.vue'
import { useAppearance } from '../features/appearance/useAppearance'
import { portalTargetKey } from '../lib/portal'
import LookPreview from '../features/settings/LookPreview.vue'
import SettingsForm from '../features/settings/SettingsForm.vue'
import { SETTINGS_TABS, TAB_OF, type SettingsSectionId, type SettingsTab } from '../features/settings/sections'

const ICONS = { general: Settings2, appearance: Palette, files: ListFilter, ai: McpMark, about: Info }

// The page keeps PR Sift's own look, like the ones beside it in the bar. The theme picked on it changes only the preview.
const { dark, themeStyle, rootAttrs, zoomStyle } = useAppearance()

const asked = () => {
  const id = location.hash.slice(1)
  return id in TAB_OF ? (id as SettingsSectionId) : undefined
}
const section = shallowRef(asked())
const tab = shallowRef<SettingsTab>(section.value ? TAB_OF[section.value] : 'general')
// Menus and tooltips open here, inside .ps-root, so they get the page's colours and styles.
const portalEl = useTemplateRef<HTMLElement>('portal')
provide(portalTargetKey, portalEl)

function go(id: SettingsTab) {
  tab.value = id
  history.replaceState(null, '', `#${id}`)
  void nextTick(() => window.scrollTo?.({ top: 0 }))
}

function onHash() {
  section.value = asked()
  if (section.value) tab.value = TAB_OF[section.value]
}
onMounted(() => window.addEventListener('hashchange', onHash))
onBeforeUnmount(() => window.removeEventListener('hashchange', onHash))
</script>

<template>
  <div class="ps-root own-page settings-page" :class="{ dark }" data-style="prsift">
    <OwnPageTop tab="settings" />
    <div class="settings-body">
      <div class="settings-side">
        <h1>Settings</h1>
        <nav aria-label="Settings">
          <button v-for="t in SETTINGS_TABS" :key="t.id" type="button" :aria-current="tab === t.id ? 'true' : undefined" @click="go(t.id)">
            <component :is="ICONS[t.id]" aria-hidden="true" />{{ t.label }}<small v-if="t.beta">Beta</small>
          </button>
        </nav>
      </div>
      <main>
        <SettingsForm v-model:tab="tab" layout="page" :section="section">
          <template #look="{ indent, guides }">
            <div class="settings-look" data-field="pink">
              <ThemeTiles />
              <div class="settings-window" role="img" :aria-label="`A review in the ${themeStyle} theme`">
                <div class="ps-root" :class="{ dark }" v-bind="rootAttrs" aria-hidden="true">
                  <LookPreview :style="zoomStyle" :indent="indent" :guides="guides" />
                </div>
              </div>
            </div>
          </template>
        </SettingsForm>
      </main>
    </div>
    <div ref="portal" />
  </div>
</template>
