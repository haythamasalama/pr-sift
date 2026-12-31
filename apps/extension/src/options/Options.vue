<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, provide, shallowRef, useTemplateRef } from 'vue'
import { Badge } from '@/components/ui/badge'
import OwnPageTop from '../components/OwnPageTop.vue'
import { useAppearance } from '../features/appearance/useAppearance'
import { useStart } from '../features/start/useStart'
import { SAMPLE_PR_URL } from '../lib/links'
import { portalTargetKey } from '../lib/portal'
import LookPreview from '../features/settings/LookPreview.vue'
import SettingsForm from '../features/settings/SettingsForm.vue'
import SettingsLinks from '../features/settings/SettingsLinks.vue'
import { SECTION_ICONS } from '../features/settings/sectionIcons'
import { SETTINGS_TABS, TAB_OF, type SettingsSectionId, type SettingsTab } from '../features/settings/sections'

// The page keeps PR Sift's own look, like the ones beside it in the bar. The theme picked on it changes only the preview.
const { dark, themeStyle, rootAttrs, zoomStyle } = useAppearance()
const { untouched } = useStart()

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
            <component :is="SECTION_ICONS[t.id]" aria-hidden="true" />{{ t.label }}<Badge v-if="t.beta" variant="outline">Beta</Badge>
          </button>
        </nav>
        <SettingsLinks page class="settings-links" />
      </div>
      <main>
        <!-- The browser's icon leads here, so someone who has not opened a review yet finds the way to one. -->
        <section v-if="untouched && tab === 'general'" class="settings-start" aria-label="Where PR Sift works">
          <div>
            <h2>PR Sift works on pull requests</h2>
            <p>Open one on GitHub, and press PR Sift in the corner.</p>
          </div>
          <a :href="SAMPLE_PR_URL" class="own-button own-button-small">Try a sample</a>
        </section>
        <SettingsForm v-model:tab="tab" layout="page" :section="section">
          <template #look="{ indent, guides }">
            <div class="settings-window" role="img" :aria-label="`A review in the ${themeStyle} theme`">
              <div class="ps-root" :class="{ dark }" v-bind="rootAttrs" aria-hidden="true">
                <LookPreview :style="zoomStyle" :indent="indent" :guides="guides" />
              </div>
            </div>
          </template>
        </SettingsForm>
      </main>
    </div>
    <div ref="portal" />
  </div>
</template>
