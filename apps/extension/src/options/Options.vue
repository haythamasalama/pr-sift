<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, provide, shallowRef, useTemplateRef } from 'vue'
import { Button } from '@/components/ui/button'
import OwnPageTop from '../components/OwnPageTop.vue'
import { useAppearance } from '../features/appearance/useAppearance'
import { useStart } from '../features/start/useStart'
import { SAMPLE_PR_URL } from '../lib/links'
import { portalTargetKey } from '../lib/portal'
import SettingsForm from '../features/settings/SettingsForm.vue'
import SettingsNav from '../features/settings/SettingsNav.vue'
import { TAB_OF, type SettingsSectionId, type SettingsTab } from '../features/settings/sections'

// The page keeps PR Sift's own look, like the ones beside it in the bar. The theme picked on it changes only the samples.
const { dark } = useAppearance()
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
    <div class="set-frame">
      <div class="set settings-body">
        <aside>
          <h1>Settings</h1>
          <SettingsNav :current="tab" @pick="go" />
        </aside>
        <main>
          <SettingsForm v-model:tab="tab" layout="page" :section="section">
            <template #start>
              <!-- The browser's icon leads here, so someone who has not opened a review yet finds the way to one. -->
              <div v-if="untouched" class="set-card set-start">
                <div class="set-lab"><span>See it on a real pull request</span></div>
                <Button as-child variant="outline" class="set-b"><a :href="SAMPLE_PR_URL">Try a sample</a></Button>
              </div>
            </template>
          </SettingsForm>
        </main>
      </div>
    </div>
    <div ref="portal" />
  </div>
</template>
