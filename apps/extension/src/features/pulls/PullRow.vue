<script setup lang="ts">
import { computed, onBeforeUnmount } from 'vue'
import { MessageSquare, Tag } from '@lucide/vue'
import { canActOnPull, isMine, reviewPick, reviewPill, timeAgo, type PullItem } from '@pr-sift/core'
import CountBadge from '@/components/CountBadge.vue'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import { usePullList } from './context'
import { CLICKABLE, PILL, TICK } from './controls'
import ChecksIcon from './ChecksIcon.vue'
import FilterButton from './FilterButton.vue'
import LabelChip from './LabelChip.vue'
import LabelPicker from './LabelPicker.vue'
import OwnerIcon from './OwnerIcon.vue'
import PullActions from './PullActions.vue'
import RepoLink from './RepoLink.vue'
import StatusPill from './StatusPill.vue'
import { TONE_TEXT } from './tones'

// `where` leaves out what the group heading already says.
const { pull, where } = defineProps<{ pull: PullItem; where: 'full' | 'repo' | 'number' }>()

const { me, now, view, ci, outcomes, selected, select, open, prefetch } = usePullList()
const shown = computed(() => view.value.shown)
const compact = computed(() => view.value.density === 'compact')
const review = computed(() => reviewPill(pull, me.value, shown.value.checks))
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
    class="relative flex items-center gap-4 rounded-xl px-3.5 before:absolute before:inset-x-3.5 before:top-0 before:h-px before:bg-input before:content-['']"
    :class="selected.has(pull.url) ? 'bg-primary/10 dark:bg-primary/20' : 'hover:bg-muted'"
    :data-ticked="selected.has(pull.url) || undefined"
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
    <div class="flex min-w-0 flex-1 items-center gap-4" :class="compact ? 'py-1.5' : 'py-[11px]'">
      <div class="flex min-w-0 flex-1 flex-col" :class="compact ? 'gap-0.5' : 'gap-1'">
        <!-- The padding leaves room for the ring of what has the keyboard's focus, which the line would cut. -->
        <div class="-m-0.5 flex min-w-0 items-center gap-2 overflow-hidden p-0.5">
          <!-- The link covers the row, so a click anywhere but on a filter or an action opens the pull request. -->
          <a
            :href="pull.url"
            class="truncate font-medium no-underline outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-ring/50 focus-visible:after:ring-inset"
            :class="[
              compact ? 'text-[13px] leading-[18px]' : 'text-sm leading-[22px]',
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
              ><LabelChip :label="l" :class="PILL"
            /></FilterButton>
            <LabelPicker v-if="pull.canLabel && !outcomes.has(pull.url)" :pulls="[pull]">
              <Button
                variant="ghost"
                size="icon-xs"
                class="relative z-1 shrink-0 text-muted-foreground hover:text-foreground"
                :aria-label="`Edit the labels of #${pull.number}`"
                title="Edit labels"
                ><Tag
              /></Button>
            </LabelPicker>
          </template>
          <FilterButton
            v-if="conflicts"
            :by="{ kind: 'review', value: 'conflicts' }"
            name="conflicts"
            title="It conflicts with the base branch"
            ><StatusPill tone="danger" :class="PILL">Conflicts</StatusPill></FilterButton
          >
        </div>
        <div
          class="-m-0.5 flex min-w-0 items-center gap-2 overflow-hidden p-0.5 whitespace-nowrap text-muted-foreground"
          :class="compact ? 'text-[11px]' : 'text-xs'"
        >
          <span class="flex shrink-0 items-center gap-1.5 tabular-nums">
            <OwnerIcon v-if="where === 'full'" :owner="pull.owner" />
            <span
              ><RepoLink
                v-if="where !== 'number'"
                :owner="pull.owner"
                :repo="pull.repo"
                class="relative z-1 hover:text-foreground"
                :class="CLICKABLE"
                ><template v-if="where === 'full'">{{ pull.owner }}/</template>{{ pull.repo }}</RepoLink
              >#{{ pull.number }}</span
            >
          </span>
          <!-- In a narrow list the status moves here, so the title keeps its room. -->
          <span v-if="shown.review || shown.checks" class="hidden items-center gap-1.5 @max-3xl:flex">
            <ChecksIcon v-if="shown.checks && pull.state?.checks" :pull="pull" />
            <FilterButton v-if="shown.review" :by="reviewPick(pull, me, shown.checks)" :name="review.text" :title="review.hint"
              ><StatusPill :tone="review.tone" class="h-4 px-1.5 text-[11px]" :class="PILL">{{ review.text }}</StatusPill></FilterButton
            >
          </span>
          <FilterButton
            v-if="shown.author && pull.author"
            :by="{ kind: 'author', value: pull.author.login }"
            :name="`the author ${pull.author.login}`"
            class="gap-1.5 hover:text-foreground"
          >
            <Avatar class="size-4"
              ><AvatarImage v-if="pull.author.avatarUrl" :src="pull.author.avatarUrl" alt="" /><AvatarFallback
                class="text-[9px] uppercase"
                >{{ pull.author.login.slice(0, 1) }}</AvatarFallback
              ></Avatar
            ><span :class="CLICKABLE">{{ pull.author.login }}</span>
          </FilterButton>
          <span v-if="shown.branch" class="min-w-[8ch] truncate font-mono text-[11px]">{{ pull.branch }}</span>
          <time v-if="shown.time" :datetime="pull.updatedAt" class="shrink-0">{{ updated }}</time>
          <span v-if="shown.size" class="shrink-0 tabular-nums @max-xl:hidden"
            ><span class="text-success-fg">+{{ pull.additions }}</span> <span class="text-destructive">−{{ pull.deletions }}</span></span
          >
          <span v-if="shown.comments && pull.comments" class="flex shrink-0 items-center gap-1"
            ><MessageSquare class="size-3.5" /><CountBadge :count="pull.comments" class="-my-0.5" /><span class="sr-only">
              comments</span
            ></span
          >
        </div>
      </div>
      <span v-if="shown.checks && ci" class="flex w-6 shrink-0 justify-center @max-3xl:hidden">
        <Skeleton v-if="!pull.state" class="size-4 rounded-full" />
        <ChecksIcon v-else :pull="pull" />
      </span>
      <span v-if="shown.review" class="flex w-36 shrink-0 items-center text-[13px] @max-3xl:hidden">
        <FilterButton :by="reviewPick(pull, me, shown.checks)" :name="review.text" :title="review.hint"
          ><span class="underline-offset-4 hover:underline" :class="TONE_TEXT[review.tone]">{{ review.text }}</span></FilterButton
        >
      </span>
    </div>
    <PullActions :pull="pull" class="relative z-1 w-64 justify-end @max-3xl:w-auto @5xl:w-[21rem]" />
  </li>
</template>
