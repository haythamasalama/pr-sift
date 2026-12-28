<script setup lang="ts">
import { computed, onBeforeUnmount } from 'vue'
import { MessageSquare } from '@lucide/vue'
import { canActOnPull, checksPick, checksPill, isMine, reviewPick, reviewPill, timeAgo, type PullItem } from '@pr-sift/core'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import { usePullList } from './context'
import { TICK } from './controls'
import { TONE_DOT } from './tones'
import FilterButton from './FilterButton.vue'
import LabelChip from './LabelChip.vue'
import OwnerIcon from './OwnerIcon.vue'
import PullActions from './PullActions.vue'
import StatusPill from './StatusPill.vue'

// `where` leaves out what the group heading already says.
const { pull, where } = defineProps<{ pull: PullItem; where: 'full' | 'repo' | 'number' }>()

const { me, now, view, outcomes, selected, select, open, prefetch } = usePullList()
const shown = computed(() => view.value.shown)
const compact = computed(() => view.value.density === 'compact')
const review = computed(() => reviewPill(pull, me.value))
const checks = computed(() => checksPill(pull))
const conflicts = computed(() => pull.state?.mergeable === 'CONFLICTING' && !isMine(pull, me.value))
const locked = computed(() => !canActOnPull(pull, me.value))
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
    class="relative flex items-center gap-4 border-t border-border px-4 transition-colors first:border-t-0"
    :class="selected.has(pull.url) ? 'bg-accent shadow-[inset_2px_0_0_var(--primary)]' : 'hover:bg-muted/60'"
  >
    <span class="relative z-1 flex" :title="locked ? 'There is nothing for you to do on this one' : undefined">
      <Checkbox
        :class="TICK"
        :model-value="selected.has(pull.url)"
        :disabled="locked || outcomes.has(pull.url)"
        :aria-label="`Select #${pull.number}`"
        @update:model-value="(v) => select([pull], v === true)"
      />
    </span>
    <div class="flex min-w-0 flex-1 items-center gap-4" :class="compact ? 'py-1.5' : 'py-2.5'">
      <div class="flex min-w-0 flex-1 flex-col" :class="compact ? 'gap-0.5' : 'gap-1'">
        <div class="flex min-w-0 items-center gap-2 overflow-hidden">
          <!-- The link covers the row, so a click anywhere but on a filter or an action opens the pull request. -->
          <a
            :href="pull.url"
            class="truncate font-semibold no-underline outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-ring/50 focus-visible:after:ring-inset"
            :class="[
              compact ? 'text-[13px] leading-[18px]' : 'text-[15px] leading-5',
              pull.draft ? 'text-muted-foreground' : 'text-foreground',
            ]"
            :title="`${pull.title}\n${pull.branch} into ${pull.base}`"
            @click="onClick"
            @pointerenter="linger"
            @pointerleave="leave"
            >{{ pull.title }}</a
          >
          <template v-if="shown.labels">
            <FilterButton
              v-for="l in pull.labels"
              :key="l.name"
              :by="{ kind: 'label', value: l.name }"
              :name="`the label ${l.name}`"
              class="rounded-full @max-3xl:hidden"
              ><LabelChip :label="l"
            /></FilterButton>
          </template>
          <FilterButton
            v-if="conflicts"
            :by="{ kind: 'review', value: 'conflicts' }"
            name="conflicts"
            title="It conflicts with the base branch"
            ><StatusPill tone="danger">Conflicts</StatusPill></FilterButton
          >
        </div>
        <div
          class="flex min-w-0 items-center gap-2 overflow-hidden whitespace-nowrap text-muted-foreground"
          :class="compact ? 'text-[11px]' : 'text-xs'"
        >
          <span class="flex shrink-0 items-center gap-1.5 tabular-nums">
            <OwnerIcon v-if="where === 'full'" :owner="pull.owner" />
            <span
              ><template v-if="where === 'full'">{{ pull.owner }}/</template><template v-if="where !== 'number'">{{ pull.repo }}</template
              >#{{ pull.number }}</span
            >
          </span>
          <!-- In a narrow list the status moves here, so the title keeps its room. -->
          <span v-if="shown.review || shown.checks" class="hidden items-center gap-1.5 @max-3xl:flex">
            <FilterButton v-if="shown.checks && checks" :by="checksPick(pull)" :name="checks.hint" :title="checks.hint" class="p-1"
              ><span class="size-[7px] rounded-full" :class="TONE_DOT[checks.tone]"
            /></FilterButton>
            <FilterButton v-if="shown.review" :by="reviewPick(pull, me)" :name="review.text" :title="review.hint"
              ><StatusPill :tone="review.tone" class="h-4 px-1.5 text-[11px]">{{ review.text }}</StatusPill></FilterButton
            >
          </span>
          <FilterButton
            v-if="shown.author && pull.author"
            :by="{ kind: 'author', value: pull.author.login }"
            :name="`the author ${pull.author.login}`"
            class="gap-1.5 hover:text-foreground hover:underline"
          >
            <Avatar class="size-4"
              ><AvatarImage v-if="pull.author.avatarUrl" :src="pull.author.avatarUrl" alt="" /><AvatarFallback
                class="text-[9px] uppercase"
                >{{ pull.author.login.slice(0, 1) }}</AvatarFallback
              ></Avatar
            >{{ pull.author.login }}
          </FilterButton>
          <span v-if="shown.branch" class="min-w-[8ch] truncate font-mono text-[11px]">{{ pull.branch }}</span>
          <time v-if="shown.time" :datetime="pull.updatedAt" class="shrink-0">{{ updated }}</time>
          <span v-if="shown.size" class="shrink-0 tabular-nums @max-xl:hidden"
            ><span class="text-success-fg">+{{ pull.additions }}</span> <span class="text-destructive">−{{ pull.deletions }}</span></span
          >
          <span v-if="shown.comments && pull.comments" class="flex shrink-0 items-center gap-1"
            ><MessageSquare class="size-3.5" />{{ pull.comments }}<span class="sr-only"> comments</span></span
          >
        </div>
      </div>
      <span v-if="shown.review || shown.checks" class="flex w-44 shrink-0 items-center gap-2 text-xs @max-3xl:hidden">
        <span v-if="shown.checks" class="flex w-3 shrink-0 justify-center">
          <Skeleton v-if="!pull.state" class="size-[7px] rounded-full" />
          <FilterButton v-else-if="checks" :by="checksPick(pull)" :name="checks.hint" :title="checks.hint" class="p-1">
            <span class="size-[7px] rounded-full" :class="TONE_DOT[checks.tone]" />
          </FilterButton>
        </span>
        <FilterButton v-if="shown.review" :by="reviewPick(pull, me)" :name="review.text" :title="review.hint"
          ><StatusPill :tone="review.tone">{{ review.text }}</StatusPill></FilterButton
        >
      </span>
    </div>
    <PullActions :pull="pull" class="relative z-1 w-64 justify-end @max-3xl:w-auto @5xl:w-[21rem]" />
  </li>
</template>
