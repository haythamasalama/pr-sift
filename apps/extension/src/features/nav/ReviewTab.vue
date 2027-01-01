<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { GitBranch, X } from '@lucide/vue'
import type { StatusTone } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import ProgressRing from '../review/ProgressRing.vue'
import TabMenu from './TabMenu.vue'
import { plainClick } from './clicks'
import type { Side } from './halves'
import { shortTitle, type OpenTab } from './tabItems'

/** One open review: its progress and its number, always, and its title while it is on screen or where there is room. */
const {
  tab,
  on,
  side = false,
  away = false,
  splits = false,
} = defineProps<{
  tab: OpenTab
  on: boolean
  side?: boolean
  /** Its column was hidden, so nothing may stay open beside it. */
  away?: boolean
  /** It can share the page with another tab. */
  splits?: boolean
}>()
const emit = defineEmits<{ pick: []; close: []; grab: [event: PointerEvent]; split: [side: Side] }>()

const title = computed(() => shortTitle(tab.title))
// A closed tab is only a number on top, so what it is comes up beside the pointer.
const peeking = shallowRef(false)
watch(
  () => away,
  () => (peeking.value = false),
)
function pick() {
  peeking.value = false
  emit('pick')
}
const TONE: Record<StatusTone, string> = {
  danger: 'text-destructive',
  attention: 'text-attention',
  success: 'text-success-fg',
  muted: 'text-muted-foreground',
  merged: 'text-merged',
}
</script>

<template>
  <HoverCard :open="peeking && !on && !away" :open-delay="200" :close-delay="120" @update:open="peeking = $event">
    <TabMenu :disabled="!splits" @split="emit('split', $event)">
      <div
        class="ps-tab group/tab relative flex min-w-0 items-center text-foreground"
        :class="[
          side ? 'h-9 shrink-0' : on ? 'h-10 max-w-[420px] min-w-36 shrink pb-1' : 'h-10 shrink-0 pb-1',
          side && !on ? 'mr-[13px]' : '',
        ]"
        :data-on="on || undefined"
        @contextmenu="peeking = false"
      >
        <span v-if="on" class="ps-slab" :class="side ? 'ps-slab-side' : 'ps-slab-top'" aria-hidden="true" />
        <HoverCardTrigger as-child>
          <a
            :href="tab.href"
            :aria-label="`${tab.number} ${tab.title}`"
            :aria-current="on ? 'page' : undefined"
            draggable="false"
            class="relative flex h-full min-w-0 flex-1 items-center gap-2 rounded-lg pl-3 text-(length:--tab-text) font-medium text-inherit no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
            :class="on || side ? '' : 'pr-3'"
            @click="plainClick($event, pick)"
            @auxclick.middle.prevent="emit('close')"
            @pointerdown="splits && emit('grab', $event)"
          >
            <ProgressRing small :done="tab.done" :total="tab.total" />
            <span class="shrink-0 tabular-nums">{{ tab.number }}</span>
            <span v-if="title && (on || side)" class="truncate">{{ title }}</span>
          </a>
        </HoverCardTrigger>
        <Button
          v-if="on || side"
          variant="ghost"
          size="icon-xs"
          class="relative ml-1 size-[22px] shrink-0 text-muted-foreground"
          :class="[
            side ? (on ? 'mr-[17px]' : 'mr-1') : 'mr-2',
            on ? '' : 'opacity-0 group-focus-within/tab:opacity-100 group-hover/tab:opacity-100',
          ]"
          :aria-label="`Close ${tab.number}`"
          title="Close tab"
          @click="emit('close')"
          ><X class="size-[13px]"
        /></Button>
      </div>
    </TabMenu>
    <HoverCardContent :side="side ? 'right' : 'bottom'" align="start" :side-offset="side ? 50 : 2" class="flex flex-col gap-2 pb-3">
      <div class="flex items-start gap-2">
        <p class="min-w-0 flex-1 text-[13px] leading-[18px] font-medium">{{ title || tab.number }}</p>
        <Button
          variant="ghost"
          size="icon-xs"
          class="-mt-0.5 -mr-1.5 size-[22px] shrink-0 text-muted-foreground"
          :aria-label="`Close ${tab.number}`"
          title="Close tab"
          @click="emit('close')"
          ><X class="size-[13px]"
        /></Button>
      </div>
      <p class="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
        <span class="shrink-0 tabular-nums">{{ tab.number }}</span>
        <template v-if="tab.branch"
          ><GitBranch class="ml-0.5 size-[13px] shrink-0" /><span class="truncate text-foreground">{{ tab.branch }}</span></template
        >
      </p>
      <template v-if="tab.total">
        <p class="flex items-center gap-2 text-xs text-muted-foreground">
          <span v-if="tab.state" class="inline-flex min-w-0 items-center gap-1.5" :class="TONE[tab.state.tone]"
            ><span class="size-[7px] shrink-0 rounded-full bg-current" /><span class="truncate">{{ tab.state.label }}</span></span
          >
          <span class="ml-auto shrink-0 tabular-nums">{{ tab.done }}/{{ tab.total }} viewed</span>
        </p>
        <span class="h-1 overflow-hidden rounded-full bg-(--skeleton)" aria-hidden="true"
          ><span class="block h-full rounded-full bg-success-fg" :style="{ width: `${(100 * tab.done) / tab.total}%` }"
        /></span>
      </template>
    </HoverCardContent>
  </HoverCard>
</template>
