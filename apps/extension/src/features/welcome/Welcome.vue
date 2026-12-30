<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { ArrowLeft, ArrowRight } from '@lucide/vue'
import ClipStage from '../../components/ClipStage.vue'
import GithubMark from '../../components/GithubMark.vue'
import OwnPageTop from '../../components/OwnPageTop.vue'
import { installFonts } from '../../lib/fonts'
import { PULLS_PAGE, SAMPLE_PR_PAGE } from '../../lib/links'
import { useAppearance } from '../appearance/useAppearance'
import { AI_LOGOS } from './aiLogos'
import LanguageFilters from './LanguageFilters.vue'
import LookOptions from './LookOptions.vue'
import LookStage from './LookStage.vue'
import { lineAt, STEPS } from './steps'

// The page keeps PR Sift's own look, whatever theme is picked on it.
installFonts()
const { dark, theme, themeStyle, codeTheme } = useAppearance()

// Whoever just got it with an update did not ask for it, so it says why it is there and ends with what is new.
const updated = location.hash === '#updated'
if (updated) document.title = 'PR Sift was updated'

const index = shallowRef(0)
const line = shallowRef(0)
const progress = shallowRef(0)
const step = computed(() => STEPS[index.value]!)
const last = STEPS.length - 1
const nextClip = computed(() => {
  const id = STEPS[index.value + 1]?.id
  return id === 'looks' ? undefined : id
})
const clip = useTemplateRef<{ seek: (seconds: number) => void }>('clip')

function go(next: number) {
  index.value = Math.min(last, Math.max(0, next))
  line.value = 0
  progress.value = index.value === last ? 1 : 0
}

function onTime(seconds: number, duration: number) {
  line.value = lineAt(step.value, seconds)
  progress.value = duration ? seconds / duration : 0
}

// The last step has no clip: its second line lights up once a look was pressed.
watch([theme, themeStyle, codeTheme], () => {
  if (index.value === last) line.value = 1
})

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
    <OwnPageTop />

    <main class="welcome-main" :data-step="step.id">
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
        <div v-else-if="step.id === 'looks'" class="welcome-extra">
          <LookOptions />
          <a :href="SAMPLE_PR_PAGE" class="own-button own-button-soft welcome-sample">Try a sample pull request</a>
        </div>
      </div>

      <section class="welcome-show" :aria-label="step.name">
        <span class="welcome-number" aria-hidden="true">{{ index + 1 }}</span>
        <LookStage v-if="step.id === 'looks'" />
        <ClipStage
          v-else
          :id="step.id"
          ref="clip"
          :key="step.id"
          :dark="dark"
          :next="nextClip"
          :label="step.lines.map((l) => l.text).join(' ')"
          @time="onTime"
        />
      </section>
    </main>

    <!-- Always in the same place, whatever the step holds. -->
    <footer class="welcome-foot">
      <button type="button" class="own-button own-button-soft welcome-back" :disabled="!index" @click="go(index - 1)">
        <ArrowLeft /> Back
      </button>
      <nav aria-label="Steps">
        <ol>
          <li v-for="(s, i) in STEPS" :key="s.id">
            <button type="button" :aria-current="i === index ? 'step' : undefined" @click="go(i)">
              <i :style="{ '--p': i < index ? 1 : i === index ? progress : 0 }" /><span
                ><b>{{ i + 1 }}</b> {{ s.name }}</span
              >
            </button>
          </li>
        </ol>
      </nav>
      <div class="welcome-end">
        <template v-if="index < last">
          <button type="button" class="own-button own-button-quiet welcome-skip" @click="go(last)">Skip</button>
          <button type="button" class="own-button welcome-next" @click="go(index + 1)">Next <ArrowRight /></button>
        </template>
        <a v-else-if="updated" href="./whats-new.html#new" class="own-button welcome-next">See what’s new <ArrowRight /></a>
        <a v-else :href="PULLS_PAGE" class="own-button welcome-next"><GithubMark /> Open my pull requests</a>
      </div>
    </footer>
  </div>
</template>
