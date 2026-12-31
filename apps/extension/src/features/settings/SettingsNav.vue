<script setup lang="ts">
import { SECTION_ICONS } from './sectionIcons'
import { SETTINGS_TABS, type SettingsTab } from './sections'

const { current } = defineProps<{ current: SettingsTab }>()
const emit = defineEmits<{ pick: [id: SettingsTab] }>()
</script>

<template>
  <nav aria-label="Settings" class="set-nav">
    <button
      v-for="t in SETTINGS_TABS"
      :key="t.id"
      type="button"
      :aria-current="current === t.id ? 'true' : undefined"
      @click="emit('pick', t.id)"
    >
      <component :is="SECTION_ICONS[t.id]" aria-hidden="true" />{{ t.label }}<span v-if="t.beta" class="set-n">Beta</span>
    </button>
  </nav>
</template>
