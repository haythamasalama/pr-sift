<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, shallowRef, useTemplateRef } from 'vue'
import { ArrowLeft, ArrowRight } from '@lucide/vue'
import ClipStage from '../../components/ClipStage.vue'
import GithubMark from '../../components/GithubMark.vue'
import OwnPageTop from '../../components/OwnPageTop.vue'
import { installFonts } from '../../lib/fonts'
import { PULLS_PAGE, SAMPLE_PR_PAGE } from '../../lib/links'
import { useAppearance } from '../appearance/useAppearance'
import ThemeNames from '../story/ThemeNames.vue'
import { AI_LOGOS } from './aiLogos'
import CodePlay from './CodePlay.vue'
import LanguageFilters from './LanguageFilters.vue'
import { CODE_ACTS, lineAt, STEPS, type Step } from './steps'

// The page keeps PR Sift's own look. Only its last step takes the ground of the theme you point at.
installFonts()
const { dark } = useAppearance()

// Whoever just got it with an update did not ask for it, so it says why it is there and ends with what is new.
const updated = location.hash === '#updated'
if (updated) document.title = 'PR Sift was updated'

const index = shallowRef(0)
const line = shallowRef(0)
const progress = shallowRef(0)
const seconds = shallowRef(0)
const step = computed(() => STEPS[index.value]!)
const last = STEPS.length - 1
const nextClip = computed(() => {
  const id = STEPS.slice(index.value + 1).find((s) => s.id !== 'code')?.id
  return id === 'code' || id === 'looks' ? undefined : id
})
const clip = useTemplateRef<{ seek: (seconds: number) => void }>('clip')
const count = computed(() => step.value.counts?.find(({ at, to = Infinity }) => seconds.value >= at && seconds.value < to))
const label = computed(() => step.value.lines.map((l) => l.text).join(' '))

function go(next: number, event?: MouseEvent) {
  const to = Math.min(last, Math.max(0, next))
  if (to === index.value) return
  const from = step.value
  index.value = to
  line.value = 0
  seconds.value = 0
  progress.value = to === last ? 1 : 0
  tone.value = {}
  void turn(from.field, step.value.field, event)
}

// The color of a step spreads from the button that was pressed.
const ground = shallowRef(step.value.field)
const coming = shallowRef<Step['field']>()
const spreads = shallowRef(false)
const flood = useTemplateRef<HTMLElement>('flood')
const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
let running: Animation | undefined
async function turn(from: Step['field'], to: Step['field'], event?: MouseEvent) {
  if (running) {
    running.onfinish = null
    running.finish()
    running = undefined
  }
  spreads.value = !calm && !!flood.value?.animate
  ground.value = spreads.value ? from : to
  if (!spreads.value) return
  coming.value = to
  await nextTick()
  const { innerWidth: w, innerHeight: h } = window
  const [x, y] = event?.clientX ? [event.clientX, event.clientY] : [w / 2, h]
  const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y))
  const turning = flood.value!.animate([{ clipPath: `circle(0 at ${x}px ${y}px)` }, { clipPath: `circle(${far}px at ${x}px ${y}px)` }], {
    duration: 750,
    easing: 'cubic-bezier(0.45, 0, 0.2, 1)',
    fill: 'both',
  })
  running = turning
  turning.onfinish = () => {
    ground.value = to
    spreads.value = false
    running = undefined
  }
}
const tone = shallowRef<Record<string, string>>({})

function onTime(now: number, duration: number) {
  seconds.value = now
  line.value = lineAt(step.value, now)
  progress.value = duration ? now / duration : 0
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
  <div class="ps-root own-page welcome" :class="{ dark }" data-style="prsift" :style="tone">
    <div class="welcome-ground" :data-field="ground" />
    <div v-show="spreads" ref="flood" class="welcome-ground welcome-flood" :data-field="coming" />
    <OwnPageTop />

    <main v-if="step.id === 'looks'" class="welcome-main" data-step="looks">
      <ThemeNames @tone="tone = $event">
        <h1>{{ step.name }}</h1>
        <template #under><p>Press a name, and it’s saved.</p></template>
      </ThemeNames>
    </main>
    <main v-else class="welcome-main" :data-step="step.id">
      <div :key="step.id" class="welcome-say">
        <p v-if="updated && !index" class="welcome-why">PR Sift was updated. You’ll see this once.</p>
        <h1>{{ step.name }}</h1>
        <ol class="welcome-lines">
          <li v-for="(l, i) in step.lines" :key="l.at">
            <button type="button" :aria-current="i === line ? 'true' : undefined" @click="clip?.seek(l.at)">{{ l.text }}</button>
          </li>
        </ol>

        <div v-if="step.id === 'hide'" class="welcome-extra"><LanguageFilters /></div>
        <div v-else-if="step.id === 'ai'" class="welcome-extra">
          <p>Works with</p>
          <div class="welcome-chips">
            <span v-for="ai in AI_LOGOS" :key="ai.name"
              ><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path :d="ai.path" /></svg>{{ ai.name }}</span
            >
          </div>
        </div>
      </div>

      <section :key="step.id" class="welcome-show" :aria-label="step.name">
        <CodePlay v-if="step.id === 'code'" ref="clip" :acts="CODE_ACTS" :dark="dark" :label="label" @time="onTime" />
        <ClipStage v-else :id="step.id" ref="clip" :dark="dark" :next="nextClip" :label="label" @time="onTime" />
        <p v-if="count" :key="count.n" class="welcome-count" aria-hidden="true">
          <b>{{ count.n }}</b> {{ count.text }}
        </p>
      </section>
    </main>

    <!-- Always in the same place, whatever the step holds. -->
    <footer class="welcome-foot" :data-field="spreads ? coming : ground">
      <button
        type="button"
        class="own-button own-button-soft welcome-back"
        aria-label="Back"
        :disabled="!index"
        @click="go(index - 1, $event)"
      >
        <ArrowLeft /> Back
      </button>
      <nav aria-label="Steps">
        <ol>
          <li v-for="(s, i) in STEPS" :key="s.id">
            <button type="button" :aria-current="i === index ? 'step' : undefined" @click="go(i, $event)">
              <i :style="{ '--p': i < index ? 1 : i === index ? progress : 0 }" /><span
                ><b>{{ i + 1 }}</b> {{ s.name }}</span
              >
            </button>
          </li>
        </ol>
      </nav>
      <div class="welcome-end">
        <template v-if="index < last">
          <button type="button" class="own-button own-button-quiet welcome-skip" @click="go(last, $event)">Skip</button>
          <button type="button" class="own-button welcome-next" @click="go(index + 1, $event)">Next <ArrowRight /></button>
        </template>
        <template v-else>
          <a :href="SAMPLE_PR_PAGE" class="own-button own-button-soft welcome-sample">Try a sample</a>
          <a v-if="updated" href="./whats-new.html#new" class="own-button welcome-next">See what’s new <ArrowRight /></a>
          <a v-else :href="PULLS_PAGE" class="own-button welcome-next"><GithubMark /> My pull requests</a>
        </template>
      </div>
    </footer>
  </div>
</template>
