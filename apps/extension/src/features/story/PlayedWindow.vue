<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'
import LiveWindow from './LiveWindow.vue'
import { momentAt, type Act } from './play'
import { SCENE, type Scenes } from './scenes'

/** A window with a pointer in it that goes from place to place and presses. Whoever uses it says what time it is. */
const { acts, scenes, dark } = defineProps<{ acts: readonly Act[]; scenes: Scenes; dark: boolean }>()

const live = useTemplateRef<InstanceType<typeof LiveWindow>>('live')
const pointer = useTemplateRef<HTMLElement>('pointer')
const ripple = useTemplateRef<HTMLElement>('ripple')

const act = shallowRef(0)
const shown = shallowRef(0)
const typed = shallowRef('')
const now = computed(() => acts[shown.value]!)
const typing = computed(() => {
  const type = acts[act.value]?.type
  return type && shown.value === act.value ? { into: type.into, text: typed.value } : undefined
})

type Place = readonly [x: number, y: number]
const START: Place = [SCENE.width * 0.62, SCENE.height * 0.62]
const taken = (index: number) => scenes[acts[index]!.scene]?.spots[acts[index]!.spot ?? '']
/** Only the screen that is on can be measured. The others say where it was when they were taken. */
const spotOf = (index: number) => (index === shown.value ? live.value?.find(acts[index]!.spot ?? '') : undefined) ?? taken(index)
function lastSpot(index: number): Place {
  for (let i = index - 1; i >= 0; i--) {
    const at = taken(i)
    if (at) return at
  }
  return START
}

/** Shows that time, and says where the pointer is and where it is going, in pixels of the window. */
function show(time: number, seen = 1) {
  const at = momentAt(acts, Math.max(0, time))
  act.value = at.act
  if (shown.value !== at.shown) shown.value = at.shown
  typed.value = at.typed
  const { carry } = acts[at.act]!

  const box = live.value?.$el as HTMLElement | undefined
  const scale = (box?.offsetWidth || SCENE.width) / SCENE.width
  const from = lastSpot(at.act)
  const to = (at.shown === at.act ? spotOf(at.act) : taken(at.act)) ?? from
  const x = (from[0] + (to[0] - from[0]) * at.way) * scale
  // It goes in a slight curve, as a hand does.
  const curve = Math.sin(at.way * Math.PI) * Math.min(46, Math.abs(to[0] - from[0]) * 0.12)
  const y = (from[1] + (to[1] - from[1]) * at.way - curve) * scale + SCENE.bar
  if (pointer.value) {
    pointer.value.style.transform = `translate(${x}px, ${y}px) scale(${1 - (carry ? 1 - at.press : Math.sin(at.press * Math.PI)) * 0.16})`
    pointer.value.style.opacity = String(seen)
  }
  if (ripple.value) {
    ripple.value.style.transform = `translate(${x}px, ${y}px) scale(${0.3 + at.press * 1.1})`
    ripple.value.style.opacity = String(at.press ? (1 - at.press) * 0.5 : 0)
  }
  // What is carried was taken where it is let go, so until then it stands as far from there as the pointer does.
  if (carry && at.shown === at.act && box) {
    const held = box.querySelector<HTMLElement>('[data-carried]')
    const half = box.querySelector<HTMLElement>('[data-drop]')
    if (held) held.style.transform = `translate(${x / scale - to[0]}px, ${(y - SCENE.bar) / scale - to[1]}px)`
    if (half) half.style.opacity = at.way > 0.5 ? '1' : '0'
  }
  return { act: at.act, x, to: { x: to[0] * scale, y: to[1] * scale + SCENE.bar } }
}
defineExpose({ show })
</script>

<template>
  <LiveWindow ref="live" :scene="scenes[now.scene]" :dark="dark" :address="now.address" :typed="typing">
    <span ref="ripple" class="story-ripple" />
    <svg ref="pointer" class="story-pointer" viewBox="0 0 28 28" aria-hidden="true">
      <path d="M5 3.2v18.6l4.9-4.6 3.2 7.3 3.6-1.6-3.2-7.1h6.8z" />
    </svg>
  </LiveWindow>
</template>
