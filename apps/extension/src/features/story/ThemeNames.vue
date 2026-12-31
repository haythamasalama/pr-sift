<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import type { ThemeStyle } from '../../lib/types'
import { CODE_THEMES, THEME_STYLES, themeAttrs, useAppearance } from '../appearance/useAppearance'
import LiveWindow from './LiveWindow.vue'
import { loadScenes, type Scene } from './scenes'

/**
 * The themes by their names, in large type, over one review cut in nine. Pointing at a name dresses the whole review and the
 * page in it, and pressing it keeps it. With `play`, the scroll of the page goes through them too, and keeps none.
 */
const { play } = defineProps<{ play?: boolean }>()
/** The ground and the ink of the theme that is on, for a page that puts them on everything around this. */
const emit = defineEmits<{ tone: [tone: Record<string, string>] }>()
const { dark, theme, themeStyle, codeTheme, setTheme, setThemeStyle, setCodeTheme } = useAppearance()

const scene = shallowRef<Scene>()
loadScenes().then(
  (all) => (scene.value = all.both),
  () => {},
)

const pointed = shallowRef<ThemeStyle | null>(null)
const passed = shallowRef<ThemeStyle | null>(null)
/** What was pressed stays on until the scroll moves on. */
const held = shallowRef<ThemeStyle | null>(null)
const on = computed(() => pointed.value ?? held.value ?? passed.value)
const was = shallowRef<ThemeStyle | null>(null)
watch(on, (_, before) => (was.value = before))

function keep(style: ThemeStyle) {
  held.value = style
  void setThemeStyle(style)
}
function step(event: KeyboardEvent, by: number) {
  const names = [...(event.currentTarget as HTMLElement).querySelectorAll('button')]
  names[(names.indexOf(event.target as HTMLButtonElement) + by + names.length) % names.length]?.focus()
}
const MODES = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'As the system' },
] as const

const COUNT = THEME_STYLES.length
/** How far the cuts lean, in parts of the width. */
const LEAN = 7
const cut = (i: number) => {
  const at = (n: number) => (n === 0 ? -LEAN : n === COUNT ? 100 + LEAN : (n / COUNT) * 100)
  return `${at(i) + LEAN / 2}% 0%, ${at(i + 1) + LEAN / 2}% 0%, ${at(i + 1) - LEAN / 2}% 100%, ${at(i) - LEAN / 2}% 100%`
}

// The page takes the theme's own ground and ink. They are read from the theme, so a change there is a change here.
const probe = useTemplateRef<HTMLElement>('probe')
const tone = shallowRef<Record<string, string>>({})
watch(
  [on, dark],
  () => {
    const style = on.value && probe.value ? getComputedStyle(probe.value) : undefined
    tone.value = style ? { '--ground': style.getPropertyValue('--toolbar'), '--ground-ink': style.getPropertyValue('--foreground') } : {}
    emit('tone', tone.value)
  },
  { flush: 'post' },
)

const root = useTemplateRef<HTMLElement>('root')
const near = shallowRef(!play)
const PASS = 0.3
function onScroll() {
  const box = root.value?.getBoundingClientRect()
  if (!box) return
  if (box.top < window.innerHeight * 1.5) near.value = true
  const at = Math.floor(-box.top / (window.innerHeight * PASS) - 0.6)
  const next = at < 0 ? null : THEME_STYLES[Math.min(at, COUNT - 1)]!.value
  if (next === passed.value) return
  passed.value = next
  held.value = null
}
onMounted(() => {
  if (!play) return
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))
</script>

<template>
  <section id="themes" ref="root" class="wear" :style="play ? { height: `${100 + (COUNT + 1.4) * PASS * 100}vh` } : undefined">
    <div class="wear-stage" :style="tone">
      <span ref="probe" class="ps-root" :class="{ dark }" v-bind="themeAttrs(on ?? 'prsift')" hidden />
      <header class="wear-head">
        <slot />
        <div class="wear-row" role="group" aria-label="Light or dark">
          <button v-for="m in MODES" :key="m.value" type="button" :aria-pressed="theme === m.value" @click="setTheme(m.value)">
            {{ m.label }}
          </button>
        </div>
      </header>
      <div
        class="wear-names"
        role="group"
        aria-label="Theme"
        :data-one="!!on"
        @pointerleave="pointed = null"
        @keydown.down.prevent="step($event, 1)"
        @keydown.up.prevent="step($event, -1)"
      >
        <button
          v-for="t in THEME_STYLES"
          :key="t.value"
          type="button"
          :aria-pressed="themeStyle === t.value"
          :data-on="on === t.value"
          :data-theme-style="t.value"
          @pointerenter="pointed = t.value"
          @focus="pointed = t.value"
          @blur="pointed = null"
          @click="keep(t.value)"
        >
          {{ t.label }}
        </button>
        <slot name="under"><p>Press one, and it’s yours.</p></slot>
      </div>
      <div class="wear-show">
        <div class="wear-window" role="img" :aria-label="on ? `A review in the ${on} theme` : 'A review, cut in nine themes'">
          <template v-if="near">
            <LiveWindow
              v-for="(t, i) in THEME_STYLES"
              :key="t.value"
              :scene="scene"
              :dark="on === t.value || was === t.value ? dark : i % 2 === 1"
              :look="t.value"
              :code="codeTheme"
              address="github.com/acme/storefront/pull/482/files"
              :data-on="on === t.value"
              :data-was="was === t.value"
              :style="{ '--cut': cut(i) }"
            />
          </template>
        </div>
        <div class="wear-row" role="group" aria-label="Code colors">
          <span>Code colors</span>
          <button
            v-for="t in CODE_THEMES"
            :key="t.value"
            type="button"
            :aria-pressed="codeTheme === t.value"
            :data-code-theme="t.value"
            @click="setCodeTheme(t.value)"
          >
            {{ t.label }}
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
