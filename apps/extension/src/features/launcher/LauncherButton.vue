<script setup lang="ts">
import { computed, onScopeDispose, shallowRef, useId, watchEffect } from 'vue'
import { RefreshCw, X } from '@lucide/vue'
import BrandMark from '../../components/BrandMark.vue'
import { openPage, watchStorage } from '../../lib/extension'
import { installFonts } from '../../lib/fonts'
import { PULLS_URL, SAMPLE_PR_URL } from '../../lib/links'
import { saveSetting } from '../../lib/settings'
import type { Settings } from '../../lib/types'
import NewsArt from '../news/NewsArt.vue'
import { useNews } from '../news/useNews'
import { hideStart } from '../start/startState'
import { useStart } from '../start/useStart'

const {
  place,
  dark = false,
  dead = false,
  updateReady = '',
  externalUpdate = false,
} = defineProps<{
  /** What is on the page behind the button. Elsewhere, it only shows the way to a pull request. */
  place: 'pr' | 'list' | 'code' | 'elsewhere'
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

const TIPS = { pr: 'Filter and review these files', list: 'Filter your pull requests', code: 'Browse this code', elsewhere: '' }

const GUIDE = {
  pr: { title: 'Press here', text: 'PR Sift opens these files, ready to filter.' },
  list: { title: 'Open any pull request', text: 'This button is on every one of them.' },
  code: { title: 'Press here', text: 'PR Sift opens this code, ready to search.' },
  elsewhere: { title: 'PR Sift opens on pull requests', text: '' },
}

const { news, unannounced, markSeen, markShown } = useNews()
const { opens, guided } = useStart()
const tipId = useId()
const asked = shallowRef(false)
const autoOpen = shallowRef(false)
const offered = shallowRef(false)
onScopeDispose(watchStorage<Partial<Settings>>('settings', (settings) => (autoOpen.value = settings?.autoOpen === true)))

// A card stays beside the button until it is closed or the button is pressed. The rest of the time there is only the line
// shown while the pointer rests on it.
const card = computed(() => {
  if (dead) return null
  if (unannounced.value) return 'news'
  return guided.value || asked.value ? 'guide' : null
})
// The newest one speaks. The page behind its button has the rest.
const newest = computed(() => news.value.at(-1))
const marked = computed(() => news.value.length > 0 && !dead)
const note = computed(() => {
  if (updateReady) return `PR Sift ${updateReady} is ready`
  return news.value.length ? `New: ${news.value.map((item) => item.name).join(', ')}` : ''
})
// Code never opens by itself.
const offerAuto = computed(
  () => place !== 'code' && !note.value && (offered.value || (!autoOpen.value && opens.value >= OPENS_BEFORE_AUTO)),
)
const tip = computed(() => {
  if (dead) return 'PR Sift was updated'
  return note.value || TIPS[place]
})

// The card is PR Sift speaking, so it has its own letters. Nothing is loaded for the button alone.
watchEffect(() => card.value && installFonts())

async function press() {
  if (dead) return location.reload()
  if (place === 'elsewhere') {
    asked.value = !asked.value
    return
  }
  // Said here, so the review does not say it a second time.
  if (unannounced.value) await markShown()
  emit('open')
}

function closeCard() {
  asked.value = false
  void (card.value === 'news' ? markShown() : hideStart())
}

function readNews() {
  void markSeen()
  openPage('whats-new')
}

function toggleAuto() {
  offered.value = true
  autoOpen.value = !autoOpen.value
  void saveSetting('autoOpen', autoOpen.value)
}
</script>

<template>
  <div class="launcher" :class="{ 'launcher-dark': dark }">
    <div :id="tipId" class="launcher-tip" :data-pinned="card !== null">
      <div v-if="card" class="launcher-card" :data-card="card">
        <button type="button" class="launcher-close" aria-label="Close this card" @click="closeCard"><X /></button>
        <template v-if="card === 'news'">
          <NewsArt :id="newest!.id" />
          <div class="launcher-words">
            <b>{{ newest!.name }}</b>
            <span>{{ newest!.text }}</span>
            <button type="button" class="launcher-action" @click="readNews">See what’s new</button>
          </div>
        </template>
        <div v-else class="launcher-words">
          <b>{{ GUIDE[place].title }}</b>
          <span v-if="GUIDE[place].text">{{ GUIDE[place].text }}</span>
          <div v-if="place === 'elsewhere'" class="launcher-places">
            <a :href="PULLS_URL" class="launcher-action">My pull requests</a>
            <a :href="SAMPLE_PR_URL">Try a sample</a>
          </div>
        </div>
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
      <span v-if="externalUpdate && !dead" class="launcher-chip">Changed</span>
      <span v-else-if="marked" class="launcher-chip" data-launcher-new>New</span>
      <span v-else-if="updateReady && !dead" class="launcher-chip" data-launcher-update>Update</span>
    </button>
  </div>
</template>
