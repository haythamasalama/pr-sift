<script setup lang="ts">
import { computed, onBeforeUnmount, shallowRef, useTemplateRef, watch } from 'vue'
import { Check, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import { useSettingsOpener } from '../settings/useSettingsOpener'
import { putAway, STEP_IDS, tickSteps, type StepId } from './startState'
import { STEPS } from './steps'
import { useStart } from './useStart'

// The first steps of a new user, in a corner of the review. It covers nothing they need and stops nothing: every step is
// tried on their own pull request, and ticks itself when it is done.
const FAREWELL_MS = 4000

type Step = (typeof STEPS)[number]

/** Brings back what a filter took away, so there is something to try the step on, and says which folder to point at. */
const { prepare } = defineProps<{ prepare?: (step: StepId) => Promise<string | undefined> }>()

const openSettings = useSettingsOpener()
const { done, away, learning } = useStart()
const root = useTemplateRef<HTMLElement>('root')
const hint = shallowRef<{ step: Step; text: string; target?: HTMLElement } | null>(null)

const leaving = shallowRef(false)
let timer = 0
let skipped = false
watch(done, (now, before) => {
  if (hint.value?.target && now.includes(hint.value.step.id)) stopHint()
  if (skipped || now.length < STEP_IDS.length || before.length === 0 || before.length >= STEP_IDS.length) return
  leaving.value = true
  timer = window.setTimeout(() => (leaving.value = false), FAREWELL_MS)
})
const shown = computed(() => leaving.value || (learning.value && !away.value))
/** Marked in the list, so it is always clear where to go on. */
const next = computed(() => STEP_IDS.find((id) => !done.value.includes(id)))

/** The thing to press for this step: one that is on screen, near the middle for the code and the first one elsewhere. */
function targetOf(step: Step, folder?: string): HTMLElement | undefined {
  const page = root.value?.getRootNode() as Document | ShadowRoot | undefined
  const boxes = [...(page?.querySelectorAll<HTMLElement>(`[data-guide="${step.id}"]`) ?? [])]
    .map((el) => ({ el, box: el.getBoundingClientRect() }))
    .filter(({ box }) => box.width > 0 && box.height > 0)
  const named = boxes.find(({ el }) => folder && el.dataset.guidePath === folder)
  if (named) return named.el
  const seen = boxes.filter(({ box }) => box.top > 0 && box.bottom < window.innerHeight)
  const middle = window.innerHeight * 0.45
  if (step.id === 'note') seen.sort((a, b) => Math.abs(a.box.top - middle) - Math.abs(b.box.top - middle))
  return (seen[0] ?? boxes[0])?.el
}

function stopHint() {
  hint.value?.target?.removeAttribute('data-guided')
  hint.value = null
}

const WAIT_MS = 1200
const LOOK_AGAIN_MS = 60
let asked = 0

async function run(step: Step) {
  stopHint()
  const turn = ++asked
  if ('settings' in step) {
    void tickSteps([step.id])
    return openSettings(step.settings)
  }
  const folder = await prepare?.(step.id)
  // The files that came back are drawn a little later.
  let target = targetOf(step, folder)
  for (let waited = 0; !target && prepare && waited < WAIT_MS; waited += LOOK_AGAIN_MS) {
    await new Promise((resolve) => setTimeout(resolve, LOOK_AGAIN_MS))
    target = targetOf(step, folder)
  }
  if (turn !== asked) return
  if (target) {
    target.scrollIntoView?.({ block: 'nearest' })
    target.dataset.guided = ''
  } else void tickSteps([step.id])
  hint.value = { step, target, text: target ? step.hint : step.none }
}

/** The press on the marked thing is the step itself, so the hint stays until it is done. Writing a note needs the room. */
function onPressOutside(event: CustomEvent<{ originalEvent: Event }>) {
  const { target, step } = hint.value ?? {}
  if (target && step?.id !== 'note' && event.detail.originalEvent.composedPath().includes(target)) event.preventDefault()
}

/** For whoever knows it already: every step counts as done, so the list is gone for good and says no goodbye. */
function skipAll() {
  skipped = true
  // A step that is still looking for its place to point at must not come up after this.
  asked++
  stopHint()
  void tickSteps(STEP_IDS)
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
    <div class="flex items-center gap-1 pt-1 pr-1 pb-2 pl-2">
      <h2 class="flex-1 text-[15px] font-semibold" aria-live="polite">{{ leaving ? 'You’re all set' : 'Get started' }}</h2>
      <Button v-if="!leaving" variant="ghost" size="xs" class="text-muted-foreground" data-skip-all @click="skipAll">Skip</Button>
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
      <li v-for="step in STEPS" :key="step.id" class="relative">
        <button
          type="button"
          class="group flex w-full cursor-pointer items-center gap-3 rounded-[11px] p-2 text-left outline-none hover:bg-accent focus-visible:bg-accent"
          :class="step.id === next ? 'bg-accent ring-1 ring-border ring-inset' : ''"
          :aria-current="step.id === next ? 'step' : undefined"
          :data-step="step.id"
          @click="run(step)"
        >
          <span
            class="grid size-9 shrink-0 place-items-center rounded-[10px]"
            :class="done.includes(step.id) ? 'bg-foreground text-background' : 'border bg-background'"
          >
            <component :is="done.includes(step.id) ? Check : step.icon" class="size-[18px]" aria-hidden="true" />
          </span>
          <span class="flex min-w-0 flex-1 flex-col">
            <span class="text-[13px] leading-[18px] font-medium">{{ step.label }}</span>
            <span class="text-xs leading-4 text-muted-foreground">{{ step.text }}</span>
          </span>
          <span v-if="done.includes(step.id)" class="sr-only">Done</span>
          <span v-else class="size-6 shrink-0" />
        </button>
        <!-- Beside the step and not in it: pressing the step tries it, pressing the circle only marks it. -->
        <button
          v-if="!done.includes(step.id)"
          type="button"
          class="group/mark absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center rounded-[11px] outline-none"
          :aria-label="`Mark “${step.label}” as done`"
          :data-mark="step.id"
          @click="tickSteps([step.id])"
        >
          <span
            class="grid size-5 place-items-center rounded-full border border-foreground/25 bg-background text-transparent transition-colors group-hover/mark:border-foreground group-hover/mark:bg-foreground group-hover/mark:text-background group-focus-visible/mark:border-foreground group-focus-visible/mark:bg-foreground group-focus-visible/mark:text-background"
          >
            <Check class="size-3" stroke-width="3" aria-hidden="true" />
          </span>
        </button>
      </li>
    </ol>
  </aside>

  <Popover :open="Boolean(hint)" @update:open="(open: boolean) => !open && stopHint()">
    <!-- With nothing to point at it stands beside the list, never over it. -->
    <PopoverAnchor :reference="hint?.target ?? root ?? undefined" />
    <PopoverContent
      v-if="hint"
      :side="hint.target ? 'bottom' : 'left'"
      :align="hint.target ? 'start' : 'end'"
      :side-offset="10"
      :collision-padding="12"
      class="w-60 gap-1 p-3"
      data-start-hint
      @open-auto-focus.prevent
      @close-auto-focus.prevent
      @focus-outside.prevent
      @pointer-down-outside="onPressOutside"
    >
      <h2 class="text-sm font-semibold">{{ hint.step.label }}</h2>
      <p class="text-xs leading-[18px] text-muted-foreground">{{ hint.text }}</p>
    </PopoverContent>
  </Popover>
</template>
