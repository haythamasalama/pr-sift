<script setup lang="ts">
import RepoIcon from './RepoIcon.vue'

const { repo, short = false } = defineProps<{ repo: { owner: string; repo: string } | null; short?: boolean }>()
</script>

<template>
  <h1 class="flex min-w-0 items-center gap-2 text-[13px] leading-[18px]" :title="repo ? `${repo.owner}/${repo.repo}` : undefined">
    <RepoIcon :owner="repo?.owner" class="size-[22px] rounded-md" />
    <span v-if="!repo" class="truncate font-semibold" :class="short ? 'sr-only' : ''">All repositories</span>
    <!-- Where both don't fit, the owner is cut and the name stays whole. -->
    <span v-else class="flex min-w-0" :class="short ? 'sr-only' : ''">
      <span class="min-w-6 shrink-[9999] truncate text-muted-foreground">{{ repo.owner }}</span>
      <span class="mx-1 shrink-0 text-muted-foreground/60">/</span>
      <span class="truncate font-semibold">{{ repo.repo }}</span>
    </span>
  </h1>
</template>
