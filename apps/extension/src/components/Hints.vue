<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

/**
 * Every `title` under `root`, in PR Sift's own look. The browser's bubble is grey, comes late, opens at the pointer and covers what
 * it is about; this one stands under it. A second line in the title is a reason, said quieter: `Can’t merge\nHas merge conflicts`.
 */
const { root } = defineProps<{ root: HTMLElement | null }>()

const REST = 350
/** What has words of its own is clear without a hint, so its hint waits for a pointer that really stays. */
const REST_ON_WORDS = 700
/** From one icon straight to the next there is nothing to wait for. */
const NEXT = 300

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

const wordsOf = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim()
const cutOff = (el: HTMLElement) => [el, ...el.querySelectorAll<HTMLElement>('.truncate')].some((e) => e.scrollWidth > e.clientWidth + 1)

function show(el: HTMLElement) {
  hide()
  // Its title is put away even when nothing is said, or the browser would say it.
  at.value = el
  text.value = el.title
  el.removeAttribute('title')
  if (!text.value.trim() || el.getAttribute('aria-expanded') === 'true') return
  const words = wordsOf(el.textContent)
  // A name that is in full view, on its own or at the end of its path, is not said again.
  if (words && wordsOf(text.value).endsWith(words) && !cutOff(el)) return
  const rest = words && !el.closest('.ps-bar') ? REST_ON_WORDS : REST
  timer = window.setTimeout(() => (open.value = el.isConnected), Date.now() - closedAt < NEXT ? 0 : rest)
}

function onOver(e: PointerEvent) {
  if (e.pointerType === 'touch') return
  const target = e.target as Element
  const titled = target.closest?.<HTMLElement>('[title]')
  // A button inside a row that has a title says its own.
  if (at.value?.contains(target) && !(titled && at.value.contains(titled))) return
  if (titled) show(titled)
  else hide()
}
function onFocus(e: FocusEvent) {
  const button = (e.target as Element).closest?.<HTMLElement>(':is(button, a, [tabindex])[title]')
  if (button?.matches(':focus-visible')) show(button)
}
const leave = () => hide()
const press = () => hide(true)

const lines = computed(() => text.value.split('\n').filter((line) => line.trim()))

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
      <TooltipContent
        v-if="at"
        side="bottom"
        :side-offset="8"
        :collision-padding="8"
        class="pointer-events-none flex-col items-start gap-0 rounded-[min(var(--radius),8px)] px-2.5 py-1.5 leading-4 font-medium"
      >
        <span v-for="(line, i) in lines" :key="i" class="max-w-full wrap-anywhere" :class="i ? 'font-normal opacity-75' : ''">{{
          line
        }}</span>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
</template>
