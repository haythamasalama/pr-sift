<script setup lang="ts">
import { onBeforeUnmount, onMounted, provide, shallowRef, useTemplateRef } from 'vue'
import OwnPageTop from '../components/OwnPageTop.vue'
import { useAppearance } from '../features/appearance/useAppearance'
import { portalTargetKey } from '../lib/portal'
import SettingsForm from '../features/settings/SettingsForm.vue'
import SettingsNav from '../features/settings/SettingsNav.vue'
import { TAB_OF, type SettingsSectionId, type SettingsTab } from '../features/settings/sections'

const { dark, rootAttrs, zoomStyle } = useAppearance()
const section = (location.hash.slice(1) || undefined) as SettingsSectionId | undefined
const form = useTemplateRef<InstanceType<typeof SettingsForm>>('form')
const current = shallowRef<SettingsTab>(section ? TAB_OF[section] : 'general')
// Menus and tooltips open here, inside .ps-root, so they get the theme's colours and styles.
const portalEl = useTemplateRef<HTMLElement>('portal')
provide(portalTargetKey, portalEl)

let pickedAt = 0

function go(id: SettingsTab) {
  pickedAt = Date.now()
  current.value = id
  void form.value?.scrollToSection(id)
  history.replaceState(null, '', `#${id}`)
}

function track() {
  // Scrolling to a short section near the end lands on the page bottom, which would mark the last section instead.
  if (Date.now() - pickedAt < 800) return
  const sections = [...document.querySelectorAll<HTMLElement>('section[data-section]')]
  const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
  const passed = sections.filter((s) => s.getBoundingClientRect().top <= window.innerHeight / 3)
  const active = atBottom ? sections.at(-1) : passed.at(-1)
  if (active) current.value = active.dataset.section as SettingsTab
}

onMounted(() => window.addEventListener('scroll', track, { passive: true }))
onBeforeUnmount(() => window.removeEventListener('scroll', track))
</script>

<template>
  <div class="ps-root min-h-screen bg-background text-foreground" :class="{ dark }" v-bind="rootAttrs">
    <OwnPageTop tab="settings" />
    <!-- The interface size changes the settings, not the bar, which is the same on every page. -->
    <div :style="zoomStyle">
      <div class="mx-auto flex max-w-5xl flex-col gap-8 px-6 pt-8 pb-10">
        <header>
          <h1 class="text-lg leading-6 font-semibold">Settings</h1>
          <p class="text-sm text-muted-foreground">Changes apply right away, here and in open reviews.</p>
        </header>

        <div class="grid items-start gap-8 md:grid-cols-[11rem_minmax(0,1fr)]">
          <SettingsNav page :current="current" class="md:sticky md:top-24" @pick="go" />
          <main class="min-w-0">
            <SettingsForm ref="form" layout="page" :section="section" />
          </main>
        </div>
      </div>
      <div ref="portal" />
    </div>
  </div>
</template>
