<script setup lang="ts">
import BrandMark from '../../components/BrandMark.vue'
import OwnerIcon from '../pulls/OwnerIcon.vue'

const { repo, short = false } = defineProps<{ repo: { owner: string; repo: string } | null; short?: boolean }>()
</script>

<template>
  <h1
    class="flex min-w-0 items-center gap-[9px] text-[13px] leading-5 font-semibold"
    :title="repo ? `${repo.owner}/${repo.repo}` : undefined"
  >
    <OwnerIcon v-if="repo" :owner="repo.owner" class="size-6 shrink-0 rounded-[7px]" />
    <span v-else class="flex size-6 shrink-0 items-center justify-center rounded-[7px] bg-primary text-primary-foreground">
      <BrandMark class="size-3.5" />
    </span>
    <span :class="short ? 'sr-only' : 'truncate'">{{ repo ? `${repo.owner}/${repo.repo}` : 'All repositories' }}</span>
  </h1>
</template>
