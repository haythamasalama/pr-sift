<script setup lang="ts">
import { computed } from 'vue'
import { sectionElementId, type SettingsSectionId } from './sections'

const {
  id,
  title,
  description,
  page = false,
} = defineProps<{
  id: SettingsSectionId
  title: string
  description: string
  /** On the settings page the section has a title of its own. In the review its tab names it, so only screen readers hear one. */
  page?: boolean
}>()

const elementId = computed(() => sectionElementId(id))
</script>

<template>
  <section :id="elementId" :data-section="id" :aria-labelledby="`${elementId}-title`" class="flex scroll-mt-6 flex-col">
    <header :class="page ? 'settings-head' : 'sr-only'">
      <h2 :id="`${elementId}-title`" tabindex="-1" class="outline-none">{{ title }}</h2>
      <p>{{ description }}</p>
    </header>
    <!-- In the window the rows are short and need no lines between them. -->
    <div class="flex flex-col" :class="page ? 'settings-panel divide-y divide-border' : '*:data-[slot=field]:py-1.5'">
      <slot />
    </div>
  </section>
</template>
