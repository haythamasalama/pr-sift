<script setup lang="ts">
import { useTemplateRef, watch } from 'vue'
import { ChevronLeft } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import RepoMark from '../../components/RepoMark.vue'
import { canAnimate, EASE, FADE } from '../../lib/motion'
import { repoKey, type RepoRef } from '../code/source'
import OwnerIcon from '../pulls/OwnerIcon.vue'
import { plainClick } from './clicks'

/** Where you are: the repository of the tab on screen, or all of them on their list. */
const {
  repo,
  ofAll = false,
  short = false,
} = defineProps<{
  repo: RepoRef | null
  /** There is a list of all repositories to go back to. */
  ofAll?: boolean
  short?: boolean
}>()
const emit = defineEmits<{ all: [] }>()

const name = useTemplateRef<HTMLElement>('name')
watch(
  () => repoKey(repo),
  () => {
    if (name.value && canAnimate(name.value)) name.value.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: FADE, easing: EASE })
  },
  { flush: 'post' },
)
</script>

<template>
  <div ref="name" class="flex min-w-0 items-center">
    <Button v-if="ofAll && repo" as-child variant="ghost" size="icon-sm" class="mr-0.5 -ml-1.5 shrink-0 text-muted-foreground">
      <a href="/pulls" title="All repositories" aria-label="All repositories" @click="plainClick($event, () => emit('all'))"
        ><ChevronLeft
      /></a>
    </Button>
    <h1 class="flex min-w-0 items-center gap-2 text-sm leading-5 font-semibold" :title="repo ? `${repo.owner}/${repo.repo}` : undefined">
      <OwnerIcon v-if="repo" :key="repo.owner" :owner="repo.owner" class="size-[22px] shrink-0" />
      <span v-else class="flex size-[22px] shrink-0 items-center justify-center text-muted-foreground"><RepoMark class="size-4" /></span>
      <span class="truncate" :class="short ? 'sr-only' : ''">{{ repo ? repo.repo : 'All repositories' }}</span>
    </h1>
  </div>
</template>
