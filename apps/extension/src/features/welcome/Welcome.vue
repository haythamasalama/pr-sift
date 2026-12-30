<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, type Component } from 'vue'
import { ArrowLeft, ArrowRight } from '@lucide/vue'
import BrandLogo from '../../components/BrandLogo.vue'
import GithubMark from '../../components/GithubMark.vue'
import { installFonts } from '../../lib/fonts'
import { PULLS_PAGE, SAMPLE_PR_PAGE } from '../../lib/links'
import { useAppearance } from '../appearance/useAppearance'
import FilterDemo from './FilterDemo.vue'
import LookDemo from './LookDemo.vue'
import NotesDemo from './NotesDemo.vue'
import PlacesDemo from './PlacesDemo.vue'
import SiftDemo from './SiftDemo.vue'

interface Slide {
  id: string
  name: string
  title: string
  text: string
  demo: Component
}

// One idea, one line and one thing to press on each. Nothing moves on by itself.
const SLIDES: readonly Slide[] = [
  {
    id: 'sift',
    name: 'PR Sift',
    title: 'This is PR Sift',
    text: 'It takes a big pull request down to the files worth reading. Press the button.',
    demo: SiftDemo,
  },
  {
    id: 'filter',
    name: 'Files',
    title: 'Hide what you don’t read',
    text: 'Click a type to see only its files. Shift-click a type or a folder to hide it.',
    demo: FilterDemo,
  },
  {
    id: 'notes',
    name: 'Notes and AI',
    title: 'Leave notes only you see',
    text: 'Write on any line. Your own AI can read the note and answer beside it.',
    demo: NotesDemo,
  },
  {
    id: 'look',
    name: 'Colors',
    title: 'Make it look like yours',
    text: 'Pick a theme and your code colors. They are saved as you press.',
    demo: LookDemo,
  },
  {
    id: 'places',
    name: 'Where it is',
    title: 'Find it in two places',
    text: 'On every pull request on GitHub, and in your browser’s toolbar.',
    demo: PlacesDemo,
  },
]

// The page keeps PR Sift's own look, whatever theme is picked on it.
installFonts()
const { dark } = useAppearance()
const index = shallowRef(0)
const slide = computed(() => SLIDES[index.value]!)
const last = computed(() => index.value === SLIDES.length - 1)

function go(next: number) {
  index.value = Math.min(SLIDES.length - 1, Math.max(0, next))
}

function onKey(e: KeyboardEvent) {
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
  if (e.key === 'ArrowRight') go(index.value + 1)
  if (e.key === 'ArrowLeft') go(index.value - 1)
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div class="ps-root own-page welcome" :class="{ dark }" data-style="prsift">
    <header class="welcome-top">
      <span class="own-brand"><BrandLogo /> PR Sift</span>
      <nav aria-label="Steps">
        <ol>
          <li v-for="(s, i) in SLIDES" :key="s.id">
            <button type="button" :aria-current="i === index ? 'step' : undefined" :data-passed="i < index" @click="go(i)">
              <i>{{ i + 1 }}</i> <span>{{ s.name }}</span>
            </button>
          </li>
        </ol>
      </nav>
      <button v-if="!last" type="button" class="welcome-skip" @click="go(SLIDES.length - 1)">Skip</button>
    </header>

    <main class="welcome-main">
      <div class="welcome-side">
        <div :key="slide.id" class="welcome-words" aria-live="polite">
          <h1>{{ slide.title }}</h1>
          <p>{{ slide.text }}</p>
        </div>
        <div v-if="last" class="welcome-actions" data-end>
          <a :href="PULLS_PAGE" class="own-button"><GithubMark /> Open my pull requests</a>
          <a :href="SAMPLE_PR_PAGE" class="own-button own-button-quiet">Try a sample one</a>
        </div>
        <div v-else class="welcome-actions">
          <button type="button" class="own-button" @click="go(index + 1)">Continue <ArrowRight /></button>
          <button v-if="index" type="button" class="own-button own-button-quiet" @click="go(index - 1)"><ArrowLeft /> Back</button>
        </div>
      </div>
      <section class="welcome-stage" aria-label="Try it">
        <component :is="slide.demo" :key="slide.id" class="welcome-demo" />
      </section>
    </main>
  </div>
</template>
