<script setup lang="ts">
import { onMounted, shallowRef } from 'vue'
import { Check } from '@lucide/vue'
import { SAVED_FILTER_EXAMPLES, type SavedFilter } from '@pr-sift/core'
import { getSettings, saveSetting } from '../../lib/settings'

const LANGUAGES = SAVED_FILTER_EXAMPLES.filter((example) => example.group === 'language')

const saved = shallowRef<readonly SavedFilter[]>([])
onMounted(async () => (saved.value = (await getSettings()).presets))

const has = (name: string) => saved.value.some((filter) => filter.name === name)

// Read again first: settings may be open in another tab.
async function toggle({ name, include }: SavedFilter) {
  const { presets } = await getSettings()
  const without = presets.filter((filter) => filter.name !== name)
  const next = without.length < presets.length ? without : [...presets, { name, include: [...include] }]
  saved.value = next
  await saveSetting('presets', next)
}
</script>

<template>
  <p>Add a ready filter for your language</p>
  <div class="welcome-chips">
    <button v-for="l in LANGUAGES" :key="l.name" type="button" :aria-pressed="has(l.name)" @click="toggle(l)">
      <Check v-if="has(l.name)" />{{ l.name }}
    </button>
  </div>
</template>
