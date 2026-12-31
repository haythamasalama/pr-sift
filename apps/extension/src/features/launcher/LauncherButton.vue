<script setup lang="ts">
import { computed, shallowRef, useId, watchEffect } from 'vue'
import { RefreshCw, X } from '@lucide/vue'
import BrandMark from '../../components/BrandMark.vue'
import { openPage } from '../../lib/extension'
import { installFonts } from '../../lib/fonts'
import { PULLS_URL, SAMPLE_PR_URL } from '../../lib/links'
import NewsArt from '../news/NewsArt.vue'
import { useNews } from '../news/useNews'
import { hideStart } from '../start/startState'
import { useStart } from '../start/useStart'
import GuideArt from './GuideArt.vue'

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

const GUIDE = {
  pr: { title: 'Press PR Sift below', text: 'It opens these files, ready to filter.' },
  list: { title: 'Open any pull request', text: 'This button is on every one of them.' },
  code: { title: 'Press PR Sift below', text: 'It opens this code, ready to search.' },
  elsewhere: { title: 'It opens on pull requests', text: 'Go to one, and press PR Sift there.' },
}

const { news, unannounced, markSeen, markShown } = useNews()
const { guided } = useStart()
const cardId = useId()
const asked = shallowRef(false)

// Only two things are said above the button: where to press after the first install, and what an update brought. Each card
// stays until it is closed or the button is pressed. The rest of the time the button is quiet, under the pointer too.
const card = computed(() => {
  if (dead) return null
  if (unannounced.value) return 'news'
  return guided.value || asked.value ? 'guide' : null
})
// The newest one speaks. The page behind its button has the rest.
const newest = computed(() => news.value.at(-1))
const marked = computed(() => news.value.length > 0 && !dead)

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
</script>

<template>
  <div class="launcher" :class="{ 'launcher-dark': dark }">
    <div v-if="card" :id="cardId" class="launcher-card" :data-card="card">
      <button type="button" class="launcher-close" aria-label="Close this card" @click="closeCard"><X /></button>
      <template v-if="card === 'news'">
        <NewsArt :id="newest!.id" :dark="dark" />
        <div class="launcher-words">
          <b>{{ newest!.name }}</b>
          <span>{{ newest!.text }}</span>
          <button type="button" class="launcher-action" @click="readNews">See what’s new</button>
        </div>
      </template>
      <template v-else>
        <GuideArt :place="place" />
        <div class="launcher-words">
          <b>{{ GUIDE[place].title }}</b>
          <span>{{ GUIDE[place].text }}</span>
          <div v-if="place === 'elsewhere'" class="launcher-places">
            <a :href="PULLS_URL" class="launcher-action">My pull requests</a>
            <a :href="SAMPLE_PR_URL">Try a sample</a>
          </div>
        </div>
      </template>
    </div>
    <button
      type="button"
      class="launcher-button"
      :aria-describedby="card ? cardId : undefined"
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
