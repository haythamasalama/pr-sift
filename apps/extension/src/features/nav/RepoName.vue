<script setup lang="ts">
import RepoIcon from './RepoIcon.vue'

const { repo, short = false } = defineProps<{ repo: { owner: string; repo: string } | null; short?: boolean }>()
</script>

<template>
  <h1
    class="flex min-w-0 items-center gap-2.5 text-[15px] leading-5 font-semibold tracking-[-0.01em]"
    :title="repo ? `${repo.owner}/${repo.repo}` : undefined"
  >
    <RepoIcon :owner="repo?.owner" class="size-[26px] rounded-[min(var(--radius),7px)]" />
    <span class="truncate" :class="short ? 'sr-only' : ''">{{ repo ? repo.repo : 'All repositories' }}</span>
  </h1>
</template>
