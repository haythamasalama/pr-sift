<script setup lang="ts">
import { computed, onBeforeUnmount, shallowRef, useTemplateRef, watch } from 'vue'
import { Check, ChevronRight, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import { useSettingsOpener } from '../settings/useSettingsOpener'
import { putAway, STEP_IDS, tickSteps } from './startState'
import { STEPS } from './steps'
import { useStart } from './useStart'

// The first steps of a new user, in a corner of the review. It covers nothing they need and stops nothing: every step is
// tried on their own pull request, and ticks itself when it is done.
const FAREWELL_MS = 4000

type Step = (typeof STEPS)[number]

const openSettings = useSettingsOpener()
const { done, away, learning } = useStart()
const root = useTemplateRef<HTMLElement>('root')
const hint = shallowRef<{ step: Step & { hint: string }; target: HTMLElement } | null>(null)

const leaving = shallowRef(false)
let timer = 0
watch(done, (now, before) => {
  if (hint.value && now.includes(hint.value.step.id)) stopHint()
  if (now.length < STEP_IDS.length || before.length === 0 || before.length >= STEP_IDS.length) return
  leaving.value = true
  timer = window.setTimeout(() => (leaving.value = false), FAREWELL_MS)
})
const shown = computed(() => leaving.value || (learning.value && !away.value))

/** The thing to press for this step: one that is on screen, near the middle for the code and the first one elsewhere. */
function targetOf(step: Step): HTMLElement | undefined {
  const page = root.value?.getRootNode() as Document | ShadowRoot | undefined
  const boxes = [...(page?.querySelectorAll<HTMLElement>(`[data-guide="${step.id}"]`) ?? [])]
    .map((el) => ({ el, box: el.getBoundingClientRect() }))
    .filter(({ box }) => box.width > 0 && box.height > 0)
  const seen = boxes.filter(({ box }) => box.top > 0 && box.bottom < window.innerHeight)
  const middle = window.innerHeight * 0.45
  if (step.id === 'note') seen.sort((a, b) => Math.abs(a.box.top - middle) - Math.abs(b.box.top - middle))
  return (seen[0] ?? boxes[0])?.el
}

function stopHint() {
  hint.value?.target.removeAttribute('data-guided')
  hint.value = null
}

function run(step: Step, event: MouseEvent) {
  stopHint()
  if ('settings' in step) {
    void tickSteps([step.id])
    return openSettings(step.settings)
  }
  const target = targetOf(step)
  if (target) {
    target.dataset.guided = ''
    target.scrollIntoView?.({ block: 'nearest' })
  }
  // With the sidebar closed there is no folder to point at, so the hint stays beside the step.
  hint.value = { step, target: target ?? (event.currentTarget as HTMLElement) }
}

onBeforeUnmount(() => {
  stopHint()
  window.clearTimeout(timer)
})
</script>

<template>
  <aside
    v-if="shown"
    ref="root"
    class="absolute right-4 bottom-4 z-20 w-[19rem] rounded-[16px] border bg-popover p-2 text-popover-foreground shadow-[0_4px_16px_rgb(0_0_0/0.06)] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2"
    aria-label="Get started"
    data-get-started
  >
    <div class="flex items-center gap-2 pt-1 pr-1 pb-2 pl-2">
      <h2 class="flex-1 text-[15px] font-semibold" aria-live="polite">{{ leaving ? 'You’re all set' : 'Get started' }}</h2>
      <Button v-if="!leaving" variant="ghost" size="icon-xs" title="Put away" aria-label="Put the first steps away" @click="putAway(true)">
        <X />
      </Button>
    </div>
    <div class="flex gap-1 px-2 pb-1.5" role="img" :aria-label="`${done.length} of ${STEP_IDS.length} done`">
      <span
        v-for="n in STEP_IDS.length"
        :key="n"
        class="h-1 flex-1 rounded-full transition-colors duration-300"
        :class="n <= done.length ? 'bg-foreground' : 'bg-foreground/12'"
      />
    </div>
    <ol>
      <li v-for="step in STEPS" :key="step.id">
        <button
          type="button"
          class="group flex w-full cursor-pointer items-center gap-3 rounded-[11px] p-2 text-left outline-none hover:bg-accent focus-visible:bg-accent"
          :data-step="step.id"
          @click="(e) => run(step, e)"
        >
          <span
            class="grid size-9 shrink-0 place-items-center rounded-[10px]"
            :class="done.includes(step.id) ? 'bg-foreground text-background' : 'bg-foreground/7'"
          >
            <component :is="done.includes(step.id) ? Check : step.icon" class="size-[18px]" aria-hidden="true" />
          </span>
          <span class="flex min-w-0 flex-1 flex-col">
            <span class="text-[13px] leading-[18px] font-medium">{{ step.label }}</span>
            <span class="text-xs leading-4 text-muted-foreground">{{ step.text }}</span>
          </span>
          <span v-if="done.includes(step.id)" class="sr-only">Done</span>
          <ChevronRight v-else class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
      </li>
    </ol>
  </aside>

  <Popover :open="Boolean(hint)" @update:open="(open: boolean) => !open && stopHint()">
    <PopoverAnchor :reference="hint?.target" />
    <PopoverContent
      v-if="hint"
      align="start"
      :side-offset="10"
      :collision-padding="12"
      class="w-60 gap-1 p-3"
      data-start-hint
      @open-auto-focus.prevent
      @close-auto-focus.prevent
      @focus-outside.prevent
    >
      <h2 class="text-sm font-semibold">{{ hint.step.label }}</h2>
      <p class="text-xs leading-[18px] text-muted-foreground">{{ hint.step.hint }}</p>
    </PopoverContent>
  </Popover>
</template>
