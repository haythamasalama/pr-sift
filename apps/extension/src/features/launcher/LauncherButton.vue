<script setup lang="ts">
import { computed, onScopeDispose, shallowRef, useId } from 'vue'
import { RefreshCw } from '@lucide/vue'
import BrandMark from '../../components/BrandMark.vue'
import { watchStorage } from '../../lib/extension'
import { PULLS_URL, SAMPLE_PR_URL } from '../../lib/links'
import { saveSetting } from '../../lib/settings'
import type { Settings } from '../../lib/types'
import { useNews } from '../news/useNews'
import { useStart } from '../start/useStart'

const {
  place,
  dark = false,
  dead = false,
  updateReady = '',
  externalUpdate = false,
} = defineProps<{
  /** What is on the page behind the button. Elsewhere, it only shows the way to a pull request. */
  place: 'pr' | 'list' | 'elsewhere'
  dark?: boolean
  /** Chrome replaced the extension under this page, so only a reload brings it back. */
  dead?: boolean
  updateReady?: string
  /** GitHub says the pull request changed since the page loaded. */
  externalUpdate?: boolean
}>()
const emit = defineEmits<{ open: []; hover: [] }>()

// By then the person knows what the button does, and pressing it each time is the next thing to spare them.
const OPENS_BEFORE_AUTO = 2

const { news } = useNews()
const { opens } = useStart()
const tipId = useId()
const pinned = shallowRef(false)
const autoOpen = shallowRef(false)
const offered = shallowRef(false)
onScopeDispose(watchStorage<Partial<Settings>>('settings', (settings) => (autoOpen.value = settings?.autoOpen === true)))

const note = computed(() => {
  if (updateReady) return `PR Sift ${updateReady} is ready`
  return news.value.length ? `New: ${news.value.map((item) => item.name).join(', ')}` : ''
})
const offerAuto = computed(() => !note.value && (offered.value || (!autoOpen.value && opens.value >= OPENS_BEFORE_AUTO)))
const tip = computed(() => {
  if (dead) return 'PR Sift was updated'
  return note.value || (place === 'list' ? 'Filter your pull requests' : 'Filter and review these files')
})

function press() {
  if (dead) location.reload()
  else if (place === 'elsewhere') pinned.value = !pinned.value
  else emit('open')
}

function toggleAuto() {
  offered.value = true
  autoOpen.value = !autoOpen.value
  void saveSetting('autoOpen', autoOpen.value)
}
</script>

<template>
  <div class="launcher" :class="{ 'launcher-dark': dark }">
    <div :id="tipId" class="launcher-tip" :data-pinned="pinned">
      <div v-if="place === 'elsewhere' && !dead" class="launcher-tip-body launcher-places">
        <p>PR Sift opens on pull requests</p>
        <a :href="PULLS_URL">Your pull requests</a>
        <a :href="SAMPLE_PR_URL">Try a sample</a>
      </div>
      <div v-else-if="offerAuto && !dead" class="launcher-tip-body">
        Open automatically
        <button
          type="button"
          role="switch"
          class="launcher-switch"
          aria-label="Open automatically"
          :aria-checked="autoOpen"
          @click="toggleAuto"
        />
      </div>
      <div v-else class="launcher-tip-body">{{ tip }}</div>
    </div>
    <button
      type="button"
      class="launcher-button"
      :aria-describedby="tipId"
      @click="press"
      @pointerenter="emit('hover')"
      @focus="emit('hover')"
    >
      <RefreshCw v-if="dead" />
      <BrandMark v-else viewBox="11.5 12 77 77" />
      {{ dead ? 'Reload PR Sift' : 'PR Sift' }}
      <span v-if="externalUpdate && !dead" class="launcher-changed">Changed</span>
      <span v-if="note && !dead" class="launcher-dot" data-launcher-dot />
    </button>
  </div>
</template>
