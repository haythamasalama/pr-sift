<script setup lang="ts">
import { sectionElementId, type SettingsSectionId } from './sections'

const {
  id,
  title,
  page = false,
} = defineProps<{
  id: SettingsSectionId
  title: string
  /** On the settings page a part has its name over it. In the review the window's head says it, so only screen readers hear one here. */
  page?: boolean
}>()
</script>

<template>
  <section :id="sectionElementId(id)" :data-section="id" :aria-labelledby="`${sectionElementId(id)}-title`">
    <header :class="page ? 'set-page-head' : 'sr-only'">
      <h2 :id="`${sectionElementId(id)}-title`" tabindex="-1" class="outline-none">{{ title }}</h2>
      <slot name="action" />
    </header>
    <div class="set-part"><slot /></div>
  </section>
</template>
