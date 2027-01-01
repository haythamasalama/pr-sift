<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { whenIdle } from '../../lib/idle'
import { anyLeaving, isLeaving, markLeaving } from '../../lib/leaving'
import { canAnimate, EASE, FADE, GLIDE, HOLD } from '../../lib/motion'
import type { PrFile } from '../../lib/types'
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import FileCard from './FileCard.vue'

const { files, viewed } = defineProps<{ files: PrFile[]; viewed: Record<string, string> }>()
const emit = defineEmits<{ setViewed: [file: PrFile, value: boolean] }>()

const INITIAL_BATCH = 40
const BATCH = 60

const cards = useTemplateRef<InstanceType<typeof FileCard>[]>('cards')
const limit = shallowRef(INITIAL_BATCH)
const rendered = computed(() => files.slice(0, limit.value))
let cancelGrow: (() => void) | null = null

function grow() {
  cancelGrow?.()
  if (limit.value >= files.length) return
  cancelGrow = whenIdle(() => {
    limit.value += BATCH
    grow()
  }, 100)
}

onMounted(grow)
watch(() => files.length, grow)
onBeforeUnmount(() => cancelGrow?.())

const cardFor = (filename: string) => cards.value?.find((c) => c.el?.dataset.file === filename)

function scrollParent(el: HTMLElement): HTMLElement | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(node).overflowY)) return node
  }
  return null
}

// Marking a file viewed collapses it, or removes it when viewed files are hidden. Either way the cards below move up.
// Instead of jumping, they glide from where they were (FLIP): measure every card before the change, let it happen,
// then slide each card from its old place to its new one while a removed card fades where it stood.
// When the reader was scrolled inside the card, the next file is brought to the top so they keep their place.
// Only changes the reader just made animate; cards that leave because a filter changed go at once.
const going: { el: HTMLElement; done: () => void }[] = []
let snapshot: { tops: Map<HTMLElement, number>; inside: HTMLElement | null; scroller: HTMLElement } | null = null

const cardsIn = (container: Element) =>
  [...container.children].filter((c): c is HTMLElement => c instanceof HTMLElement && c.matches('section[data-file]'))
const viewTop = (scroller: HTMLElement) => scroller.getBoundingClientRect().top + (parseFloat(getComputedStyle(scroller).paddingTop) || 0)

watch(
  () => viewed,
  () => {
    snapshot = null
    const first = cards.value?.[0]?.el
    const scroller = first ? scrollParent(first) : null
    if (!anyLeaving() || !first?.parentElement || !scroller) return
    const top = viewTop(scroller)
    const tops = new Map<HTMLElement, number>()
    let inside: HTMLElement | null = null
    for (const el of cardsIn(first.parentElement)) {
      const box = el.getBoundingClientRect()
      tops.set(el, box.top)
      if (box.top < top - 1 && box.bottom > top && isLeaving(el.dataset.file)) inside = el
    }
    snapshot = { tops, inside, scroller }
    void nextTick(glide)
  },
  { deep: true, flush: 'pre' },
)

function leave(node: Element, done: () => void) {
  const el = node as HTMLElement
  if (!snapshot?.tops.has(el) || !isLeaving(el.dataset.file)) return done()
  going.push({ el, done })
}

function glide() {
  const snap = snapshot
  snapshot = null
  const leaving = going.splice(0)
  if (!snap) return leaving.forEach((g) => g.done())
  const { tops, inside, scroller } = snap
  const isGoing = (el: Element) => leaving.some((g) => g.el === el)

  // Take removed cards out of the flow where they stand, so the cards below can move up underneath them.
  const boxes = leaving.map(({ el }) => ({ top: el.offsetTop, left: el.offsetLeft, width: el.offsetWidth }))
  leaving.forEach(({ el }, i) =>
    Object.assign(el.style, {
      position: 'absolute',
      top: `${boxes[i]!.top}px`,
      left: `${boxes[i]!.left}px`,
      width: `${boxes[i]!.width}px`,
      margin: '0',
      pointerEvents: 'none',
    }),
  )

  // Scrolled inside the card: bring it (collapsed) or the next file to the top, and keep the fading card in view.
  if (inside) {
    const order = [...tops.keys()]
    const target = order.slice(order.indexOf(inside)).find((el) => el.isConnected && !isGoing(el))
    if (target) {
      const before = scroller.scrollTop
      scroller.scrollTop += target.getBoundingClientRect().top - viewTop(scroller)
      const moved = scroller.scrollTop - before
      leaving.forEach(({ el }, i) => (el.style.top = `${boxes[i]!.top + moved}px`))
    }
  }

  const animate = leaving.length ? canAnimate(leaving[0]!.el) : !!inside && canAnimate(inside)
  if (!animate) return leaving.forEach((g) => g.done())

  const view = scroller.getBoundingClientRect()
  const container = (leaving[0]?.el ?? inside)?.parentElement
  for (const el of container ? cardsIn(container) : []) {
    const old = tops.get(el)
    if (old === undefined || isGoing(el)) continue
    const now = el.getBoundingClientRect().top
    const h = el.offsetHeight
    const offScreen = (y: number) => y > view.bottom || y + h < view.top
    if (Math.abs(old - now) < 1 || offScreen(now)) continue
    // A card that was off screen fades in where it lands, instead of racing up through an empty gap.
    if (offScreen(old)) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: GLIDE, easing: 'ease-out', delay: HOLD + FADE - 40, fill: 'backwards' })
      continue
    }
    el.animate([{ transform: `translateY(${old - now}px)` }, { transform: 'none' }], {
      duration: GLIDE,
      easing: EASE,
      delay: HOLD,
      fill: 'backwards',
    })
  }
  for (const { el, done } of leaving) {
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE, easing: 'ease-out', delay: HOLD, fill: 'both' }).finished.then(
      done,
      done,
    )
  }
}

function markViewed(file: PrFile, value: boolean) {
  if (value) markLeaving(file.filename)
  emit('setViewed', file, value)
}

/** Draws a file's card and opens it, however far down it is. */
async function reveal(filename: string) {
  const index = files.findIndex((f) => f.filename === filename)
  if (index < 0) return
  if (index >= limit.value) limit.value = index + 1
  await nextTick()
  const card = cardFor(filename)
  card?.reveal()
  await nextTick()
  return card
}

async function scrollTo(filename: string) {
  const card = await reveal(filename)
  if (!card) return
  card.el?.scrollIntoView({ block: 'start' })
  setTimeout(() => {
    card.el?.scrollIntoView({ block: 'start' })
    card.flash()
  }, 150)
}

function scrollToFolder(path: string) {
  const first = files.find((f) => f.filename.startsWith(path + '/'))
  if (first) return scrollTo(first.filename)
}

defineExpose({ reveal, scrollTo, scrollToFolder })
</script>

<template>
  <Empty v-if="!files.length" class="border-0">
    <EmptyHeader><EmptyTitle class="text-sm">No files match</EmptyTitle></EmptyHeader>
  </Empty>
  <TransitionGroup tag="div" class="relative" :css="false" @leave="leave">
    <FileCard
      v-for="f in rendered"
      :key="f.filename"
      ref="cards"
      :file="f"
      :viewed="viewed[f.filename] === f.hash"
      @viewed="markViewed(f, $event)"
    />
  </TransitionGroup>
</template>
