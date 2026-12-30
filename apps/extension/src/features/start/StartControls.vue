<script setup lang="ts">
import { nextTick, onBeforeUnmount, shallowRef, useTemplateRef, watch } from 'vue'
import { Check, ExternalLink } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import McpMark from '../../components/McpMark.vue'
import { WEBSITE_URL } from '../../lib/links'
import NewsButton from '../news/NewsButton.vue'
import { useNews } from '../news/useNews'
import { useSettingsOpener } from '../settings/useSettingsOpener'
import { hideStart, STEP_IDS } from './startState'
import StepRing from './StepRing.vue'
import { STEPS, type Step } from './steps'
import { useStart } from './useStart'

// The two things the header says about PR Sift itself: where to connect an AI, and one word that changes. It is the first
// steps for a new user, what is new after an update, and nothing the rest of the time. It needs nothing from the review.
const openSettings = useSettingsOpener()
const { done, learning } = useStart()
const { news } = useNews()

const root = useTemplateRef<HTMLElement>('root')
const menuOpen = shallowRef(false)
const guide = shallowRef<{ step: Step; target: HTMLElement } | null>(null)

function isShown(el: HTMLElement) {
  const { width, height } = el.getBoundingClientRect()
  return width > 0 && height > 0
}

/** The first of its kind that is on screen, and the button itself when the review shows none. */
function targetOf(name: string): HTMLElement | null {
  const page = root.value?.getRootNode() as Document | ShadowRoot | undefined
  const all = [...(page?.querySelectorAll<HTMLElement>(`[data-guide="${name}"]`) ?? [])]
  return all.find(isShown) ?? root.value?.querySelector<HTMLElement>('[data-start-button]') ?? null
}

function stopGuide() {
  guide.value?.target.removeAttribute('data-guided')
  guide.value = null
}

async function run(step: Step) {
  menuOpen.value = false
  stopGuide()
  if (step.settings) return openSettings(step.settings)
  if (!step.guide) return
  await nextTick()
  const target = targetOf(step.guide.target)
  if (!target) return
  target.dataset.guided = ''
  target.scrollIntoView?.({ block: 'nearest' })
  guide.value = { step, target }
}

// Doing the step is what closes its card.
watch(done, (ids) => {
  if (guide.value && ids.includes(guide.value.step.id)) stopGuide()
})
onBeforeUnmount(stopGuide)
</script>

<template>
  <div ref="root" class="flex shrink-0 items-center gap-1">
    <Button
      variant="ghost"
      class="shrink-0 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
      title="Connect your AI"
      aria-label="MCP, connect your AI"
      @click="openSettings('ai')"
    >
      <McpMark class="size-3.5" /> <span class="hidden @min-[860px]:inline">MCP</span>
    </Button>

    <NewsButton v-if="news.length" />

    <Popover v-else-if="learning" v-model:open="menuOpen">
      <PopoverTrigger as-child>
        <Button
          variant="ghost"
          class="shrink-0 gap-2 px-2 text-xs"
          data-start-button
          :aria-label="`Get started, ${done.length} of ${STEP_IDS.length} done`"
          @click="stopGuide"
        >
          <StepRing :done="done.length" :total="STEP_IDS.length" class="size-[15px]" /> Get started
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" :side-offset="8" class="w-72 gap-0 p-1.5">
        <div class="flex items-center justify-between px-2.5 pt-1.5 pb-2">
          <h2 class="text-sm font-semibold">Get started</h2>
          <span class="text-xs text-muted-foreground tabular-nums">{{ done.length }} of {{ STEP_IDS.length }}</span>
        </div>
        <ol>
          <li v-for="step in STEPS" :key="step.id">
            <Button
              variant="ghost"
              class="h-9 w-full justify-start gap-2.5 px-2.5 font-normal"
              :class="done.includes(step.id) ? 'text-muted-foreground' : ''"
              :data-step="step.id"
              @click="run(step)"
            >
              <span
                class="flex size-[18px] shrink-0 items-center justify-center rounded-full"
                :class="done.includes(step.id) ? 'bg-foreground text-background' : 'border border-foreground/30'"
              >
                <Check v-if="done.includes(step.id)" class="size-3" :stroke-width="3" />
              </span>
              {{ step.label }}
              <span v-if="done.includes(step.id)" class="sr-only">(done)</span>
            </Button>
          </li>
        </ol>
        <div class="mt-1.5 flex items-center justify-between border-t pt-1.5">
          <Button as-child variant="ghost" size="sm" class="text-muted-foreground">
            <a :href="WEBSITE_URL" target="_blank" rel="noopener noreferrer">Website <ExternalLink /></a>
          </Button>
          <Button variant="ghost" size="sm" class="text-muted-foreground" @click="hideStart">Hide</Button>
        </div>
      </PopoverContent>
    </Popover>

    <Popover :open="Boolean(guide)" @update:open="(open: boolean) => !open && stopGuide()">
      <PopoverAnchor :reference="guide?.target" />
      <PopoverContent
        v-if="guide"
        align="start"
        :side-offset="10"
        :collision-padding="12"
        class="w-64 gap-1 p-3"
        data-guide-card
        @open-auto-focus.prevent
        @close-auto-focus.prevent
        @focus-outside.prevent
      >
        <h2 class="text-sm font-semibold">{{ guide.step.label }}</h2>
        <p class="text-xs leading-[18px] text-muted-foreground">{{ guide.step.guide!.text }}</p>
      </PopoverContent>
    </Popover>
  </div>
</template>
