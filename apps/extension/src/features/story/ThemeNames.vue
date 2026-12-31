<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import type { ThemeStyle } from '../../lib/types'
import { CODE_THEMES, THEME_STYLES, themeAttrs, useAppearance } from '../appearance/useAppearance'
import LiveWindow from './LiveWindow.vue'
import { loadScenes, type Scene } from './scenes'

/**
 * The themes by their names, in large type, beside one review. Pointing at a name dresses the review and the page in it,
 * and pressing it keeps it. With `play`, the scroll of the page goes through them too, and keeps none.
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

// Each theme has a window of its own, already dressed, and only the one that is on is drawn. The next one is wiped over it
// from the side of the names. A wipe always ends before another starts, so the window is never in pieces.
const windows = new Map<ThemeStyle, HTMLElement>()
const holdWindow = (style: ThemeStyle, one: unknown) => {
  const el = (one as { $el?: HTMLElement } | null)?.$el
  if (el) windows.set(style, el)
}
const ready = ref(new Set<ThemeStyle>())
const front = shallowRef<ThemeStyle>()
const under = shallowRef<ThemeStyle>()
const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
let wiping: Animation | undefined
let queued: ThemeStyle | undefined
async function wear(style: ThemeStyle) {
  if (wiping) {
    queued = style
    wiping.updatePlaybackRate?.(2.5)
    return
  }
  if (style === front.value) return
  const isNew = !ready.value.has(style)
  ready.value.add(style)
  under.value = front.value
  front.value = style
  if (isNew) await nextTick()
  const el = windows.get(style)
  if (calm || !under.value || !el?.animate) return void (under.value = undefined)
  const wipe = el.animate(
    [{ clipPath: 'polygon(0% 0%, 0% 0%, -12% 100%, -12% 100%)' }, { clipPath: 'polygon(0% 0%, 112% 0%, 100% 100%, -12% 100%)' }],
    { duration: 520, easing: 'cubic-bezier(0.5, 0, 0.15, 1)' },
  )
  wiping = wipe
  wipe.onfinish = () => {
    wiping = undefined
    under.value = undefined
    const next = queued
    queued = undefined
    if (next) void wear(next)
  }
}
let later: ReturnType<typeof setTimeout> | undefined
/** The other windows are made one at a time, so the page never stops while it scrolls to them. */
function prepare() {
  const next = THEME_STYLES.find((t) => !ready.value.has(t.value))
  if (!next) return
  ready.value.add(next.value)
  later = setTimeout(prepare, 60)
}

/** Light, dark and the code colors change everything at once, so the page melts from one to the other. */
function softly(change: () => unknown) {
  if (calm || !document.startViewTransition) return void change()
  document.startViewTransition(async () => {
    await change()
    await nextTick()
  })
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
watch(
  [scene, near, on, themeStyle],
  () => {
    if (!scene.value || !near.value) return
    void wear(on.value ?? themeStyle.value)
    later ??= setTimeout(prepare, 60)
  },
  { flush: 'post' },
)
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
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  clearTimeout(later)
})
</script>

<template>
  <section id="themes" ref="root" class="wear" :style="play ? { height: `${100 + (COUNT + 1.4) * PASS * 100}vh` } : undefined">
    <div class="wear-stage" :style="tone">
      <span ref="probe" class="ps-root" :class="{ dark }" v-bind="themeAttrs(on ?? 'prsift')" hidden />
      <header class="wear-head">
        <slot />
        <div class="wear-row" role="group" aria-label="Light or dark">
          <button
            v-for="m in MODES"
            :key="m.value"
            type="button"
            :aria-pressed="theme === m.value"
            @click="softly(() => setTheme(m.value))"
          >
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
        <div class="wear-window" role="img" :aria-label="`A review in the ${front ?? themeStyle} theme`">
          <LiveWindow v-if="!front" :dark="dark" />
          <template v-for="t in THEME_STYLES" :key="t.value">
            <LiveWindow
              v-if="ready.has(t.value)"
              :ref="(one) => holdWindow(t.value, one)"
              :scene="scene"
              :dark="dark"
              :look="t.value"
              :code="codeTheme"
              address="github.com/acme/storefront/pull/482/files"
              :data-place="front === t.value ? 'front' : under === t.value ? 'under' : 'away'"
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
            @click="softly(() => setCodeTheme(t.value))"
          >
            {{ t.label }}
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
