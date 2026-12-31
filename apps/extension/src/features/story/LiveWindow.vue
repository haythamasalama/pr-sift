<script setup lang="ts">
import { computed, nextTick, onMounted, useTemplateRef, watch } from 'vue'
import { useElementSize } from '@vueuse/core'
import type { ThemeStyle } from '../../lib/types'
import { codeFor, themeAttrs } from '../appearance/useAppearance'
import { SCENE, type Scene } from './scenes'

/** A browser window with a real screen of PR Sift in it, as sharp as the review itself, in any theme. */
const {
  scene,
  dark,
  look = 'prsift',
  code = 'github',
  address = 'github.com/acme/storefront',
  typed,
} = defineProps<{
  scene?: Scene
  dark: boolean
  look?: ThemeStyle
  code?: string
  address?: string
  /** Words being written, and the place they go into. */
  typed?: { into: string; text: string }
}>()

const view = useTemplateRef<HTMLElement>('view')
const sheet = useTemplateRef<HTMLElement>('sheet')
const { width } = useElementSize(view)
const zoom = computed(() => (width.value || SCENE.width) / SCENE.width)

function dress() {
  const attrs = themeAttrs(look, codeFor(code, dark))
  for (const root of sheet.value?.querySelectorAll<HTMLElement>('.ps-root') ?? []) {
    root.dataset.style = attrs['data-style']
    root.dataset.code = attrs['data-code']
    root.classList.toggle('dark', dark)
  }
}
function write() {
  if (!typed) return
  const field = sheet.value?.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-spot="${typed.into}"], ${typed.into}`)
  if (field) field.value = typed.text
}
async function show() {
  await nextTick()
  dress()
  for (const el of sheet.value?.querySelectorAll<HTMLElement>('[data-scroll]') ?? []) el.scrollTop = Number(el.dataset.scroll)
  write()
}
onMounted(show)
watch(() => scene, show)
watch(() => [look, code, dark], dress)
watch(() => typed?.text, write)

/** The middle of a place on the screen, in its own pixels. */
function find(spot: string): readonly [number, number] | undefined {
  const at = sheet.value?.querySelector(`[data-spot="${spot}"], [data-go="${spot}"]`)?.getBoundingClientRect()
  const box = view.value?.getBoundingClientRect()
  if (!at?.width || !box?.width) return scene?.spots[spot]
  const scale = box.width / SCENE.width
  return [(at.left + at.width / 2 - box.left) / scale, (at.top + at.height / 2 - box.top) / scale]
}
defineExpose({ find })
</script>

<!-- eslint-disable vue/no-v-html -- the screens are a file of this repository, never anyone's text -->
<template>
  <div class="live" :data-dark="dark">
    <div class="live-bar" aria-hidden="true">
      <i /><i /><i /><span>{{ address }}</span>
    </div>
    <div ref="view" class="live-view" aria-hidden="true" inert>
      <div
        v-if="scene"
        ref="sheet"
        class="live-sheet"
        :style="{ width: `${SCENE.width}px`, height: `${SCENE.height}px`, transform: `scale(${zoom})` }"
        v-html="scene.html"
      />
      <span v-else class="live-bones" />
    </div>
    <slot />
  </div>
</template>
