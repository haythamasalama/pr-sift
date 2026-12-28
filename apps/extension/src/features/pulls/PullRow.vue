<script setup lang="ts">
import { computed, onBeforeUnmount } from 'vue'
import { MessageSquare } from '@lucide/vue'
import { checksPill, isMine, reviewPill, timeAgo, type PullItem } from '@pr-sift/core'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { usePullList } from './context'
import { TONE_DOT } from './tones'
import LabelChip from './LabelChip.vue'
import OwnerIcon from './OwnerIcon.vue'
import PullActions from './PullActions.vue'
import StatusPill from './StatusPill.vue'

// `where` leaves out what the group heading already says.
const { pull, where, indent } = defineProps<{ pull: PullItem; where: 'full' | 'repo' | 'number'; indent?: boolean }>()

const { me, now, view, open, prefetch } = usePullList()
const shown = computed(() => view.value.shown)
const compact = computed(() => view.value.density === 'compact')
const review = computed(() => reviewPill(pull, me.value))
const checks = computed(() => checksPill(pull))
const conflicts = computed(() => pull.state?.mergeable === 'CONFLICTING' && !isMine(pull, me.value))
const updated = computed(() => timeAgo(pull.updatedAt, now.value))

// A click with a modifier keeps the browser's own meaning: a new tab, a new window, a download.
function onClick(e: MouseEvent) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  e.preventDefault()
  open(pull)
}

// Passing over rows on the way somewhere else must not download every diff on the way.
const DWELL = 200
let timer = 0
const linger = () => (timer = window.setTimeout(() => prefetch(pull), DWELL))
const leave = () => window.clearTimeout(timer)
onBeforeUnmount(leave)
</script>

<template>
  <li
    class="flex items-center gap-4 border-t border-accent pr-4 transition-colors first:border-t-0 hover:bg-muted/60"
    :class="indent ? 'pl-10' : 'pl-4'"
  >
    <a
      :href="pull.url"
      class="flex min-w-0 flex-1 items-center gap-4 text-foreground no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      :class="compact ? 'py-1.5' : 'py-2.5'"
      @click="onClick"
      @pointerenter="linger"
      @pointerleave="leave"
    >
      <div class="flex min-w-0 flex-1 flex-col" :class="compact ? 'gap-0.5' : 'gap-1'">
        <div class="flex min-w-0 items-center gap-2 overflow-hidden">
          <span
            class="truncate font-semibold"
            :class="[compact ? 'text-[13px] leading-[18px]' : 'text-[15px] leading-5', pull.draft ? 'text-muted-foreground' : '']"
            :title="pull.title"
            >{{ pull.title }}</span
          >
          <template v-if="shown.labels"><LabelChip v-for="l in pull.labels" :key="l.name" :label="l" class="@max-3xl:hidden" /></template>
          <StatusPill v-if="conflicts" tone="danger" title="It conflicts with the base branch">Conflicts</StatusPill>
        </div>
        <div
          class="flex min-w-0 items-center gap-2 overflow-hidden whitespace-nowrap text-muted-foreground"
          :class="compact ? 'text-[11px]' : 'text-xs'"
        >
          <span class="flex shrink-0 items-center gap-1.5 tabular-nums" :title="`${pull.branch} into ${pull.base}`">
            <OwnerIcon v-if="where === 'full'" :owner="pull.owner" />
            <span
              ><template v-if="where === 'full'">{{ pull.owner }}/</template><template v-if="where !== 'number'">{{ pull.repo }}</template
              >#{{ pull.number }}</span
            >
          </span>
          <!-- In a narrow list the status moves here, so the title keeps its room. -->
          <span v-if="shown.review || shown.checks" class="hidden items-center gap-1.5 @max-3xl:flex">
            <span v-if="shown.checks && checks" class="size-[7px] rounded-full" :class="TONE_DOT[checks.tone]" :title="checks.hint" />
            <StatusPill v-if="shown.review" :tone="review.tone" class="h-4 px-1.5 text-[11px]" :title="review.hint">{{
              review.text
            }}</StatusPill>
          </span>
          <span v-if="shown.author && pull.author" class="flex shrink-0 items-center gap-1.5">
            <Avatar class="size-4"
              ><AvatarImage v-if="pull.author.avatarUrl" :src="pull.author.avatarUrl" alt="" /><AvatarFallback
                class="text-[9px] uppercase"
                >{{ pull.author.login.slice(0, 1) }}</AvatarFallback
              ></Avatar
            >{{ pull.author.login }}
          </span>
          <span v-if="shown.branch" class="min-w-[8ch] truncate font-mono text-[11px]" :title="pull.branch">{{ pull.branch }}</span>
          <time v-if="shown.time" :datetime="pull.updatedAt" class="shrink-0">{{ updated }}</time>
          <span v-if="shown.size" class="shrink-0 tabular-nums @max-xl:hidden"
            ><span class="text-success-fg">+{{ pull.additions }}</span> <span class="text-destructive">−{{ pull.deletions }}</span></span
          >
          <span v-if="shown.comments && pull.comments" class="flex shrink-0 items-center gap-1" :title="`${pull.comments} comments`"
            ><MessageSquare class="size-3.5" />{{ pull.comments }}</span
          >
        </div>
      </div>
      <span v-if="shown.review || shown.checks" class="flex w-44 shrink-0 items-center gap-2 text-xs @max-3xl:hidden">
        <span v-if="shown.checks" class="flex w-3 shrink-0 justify-center">
          <Skeleton v-if="!pull.state" class="size-[7px] rounded-full" />
          <span v-else-if="checks" class="size-[7px] rounded-full" :class="TONE_DOT[checks.tone]" :title="checks.hint">
            <span class="sr-only">{{ checks.hint }}</span>
          </span>
        </span>
        <StatusPill v-if="shown.review" :tone="review.tone" :title="review.hint">{{ review.text }}</StatusPill>
      </span>
    </a>
    <PullActions :pull="pull" class="w-64 justify-end @max-3xl:w-auto @5xl:w-[21rem]" />
  </li>
</template>
