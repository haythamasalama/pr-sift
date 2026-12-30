<script setup lang="ts">
import { useTemplateRef, watch } from 'vue'
import RepoMark from '../../components/RepoMark.vue'
import { canAnimate, EASE, FADE } from '../../lib/motion'
import { repoKey, type RepoRef } from '../code/source'
import OwnerIcon from '../pulls/OwnerIcon.vue'

/** Where you are: the repository of the tab on screen, or all of them on their list. */
const { repo, short = false } = defineProps<{ repo: RepoRef | null; short?: boolean }>()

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
  <h1
    ref="name"
    class="flex min-w-0 items-center gap-2 text-sm leading-5 font-semibold"
    :title="repo ? `${repo.owner}/${repo.repo}` : undefined"
  >
    <OwnerIcon v-if="repo" :key="repo.owner" :owner="repo.owner" class="size-5 shrink-0 rounded-[min(var(--radius),5px)]" />
    <span v-else class="flex size-5 shrink-0 items-center justify-center text-muted-foreground"><RepoMark class="size-4" /></span>
    <span class="truncate" :class="short ? 'sr-only' : ''">{{ repo ? repo.repo : 'All repositories' }}</span>
  </h1>
</template>
