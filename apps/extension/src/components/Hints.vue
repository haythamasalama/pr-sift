<script setup lang="ts">
import { onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

/**
 * Says what an icon does, soon after the pointer rests on it. The browser's own line for a `title` comes late and looks
 * like nothing else in PR Sift. One of these serves every button under `root`, so a button only needs its `title`.
 */
const { root } = defineProps<{ root: HTMLElement | null }>()

const REST = 350
/** From one icon straight to the next there is nothing to wait for. */
const NEXT = 300
const ICONS = ':is(button, a)[data-slot][title]'

const at = shallowRef<HTMLElement>()
const text = shallowRef('')
const open = shallowRef(false)
let timer = 0
let closedAt = 0

function hide(pressed = false) {
  window.clearTimeout(timer)
  if (open.value) closedAt = pressed ? 0 : Date.now()
  open.value = false
  // The title was only put away. One that Vue wrote meanwhile is newer.
  if (at.value && !at.value.hasAttribute('title')) at.value.setAttribute('title', text.value)
  at.value = undefined
}

function show(el: HTMLElement) {
  hide()
  // With words of its own in the page, a title only adds a detail, and the browser's line is enough for that.
  if (el.textContent?.trim() && !el.closest('.ps-bar')) return
  if (el.getAttribute('aria-expanded') === 'true') return
  at.value = el
  text.value = el.title
  el.removeAttribute('title')
  timer = window.setTimeout(() => (open.value = el.isConnected), Date.now() - closedAt < NEXT ? 0 : REST)
}

function onOver(e: PointerEvent) {
  if (e.pointerType === 'touch') return
  const target = e.target as Element
  if (at.value?.contains(target)) return
  const icon = target.closest?.<HTMLElement>(ICONS)
  if (icon) show(icon)
  else hide()
}
function onFocus(e: FocusEvent) {
  const icon = (e.target as Element).closest?.<HTMLElement>(ICONS)
  if (icon?.matches(':focus-visible')) show(icon)
}
const leave = () => hide()
const press = () => hide(true)

const EVENTS = {
  pointerover: onOver,
  pointerleave: leave,
  pointerdown: press,
  keydown: press,
  wheel: leave,
  focusin: onFocus,
  focusout: leave,
}
let stop = () => {}
onMounted(() => {
  const el = root
  if (!el) return
  const all = Object.entries(EVENTS) as [string, (e: Event) => void][]
  for (const [type, listener] of all) el.addEventListener(type, listener, { capture: type !== 'pointerleave', passive: true })
  stop = () => all.forEach(([type, listener]) => el.removeEventListener(type, listener, { capture: type !== 'pointerleave' }))
})
onBeforeUnmount(() => {
  hide()
  stop()
})
</script>

<template>
  <TooltipProvider disable-hoverable-content>
    <Tooltip :open="open">
      <TooltipTrigger as="span" hidden :reference="at" />
      <TooltipContent v-if="at" :side-offset="6" class="pointer-events-none px-2.5 py-1 font-medium">{{ text }}</TooltipContent>
    </Tooltip>
  </TooltipProvider>
</template>
