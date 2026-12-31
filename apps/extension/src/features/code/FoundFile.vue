<script setup lang="ts">
import { computed } from 'vue'
import CountBadge from '@/components/CountBadge.vue'
import { ROW } from '@/components/controls'
import FileIcon from '../icons/FileIcon.vue'

/** The file over its lines in a list of results. */
const { path, count = 0 } = defineProps<{ path: string; count?: number }>()
const cut = computed(() => path.lastIndexOf('/'))
</script>

<template>
  <button type="button" :class="[ROW, 'gap-2 px-2.5']" :title="path">
    <FileIcon :path="path" />
    <span class="max-w-[75%] shrink-0 truncate font-medium">{{ path.slice(cut + 1) }}</span>
    <span class="min-w-0 flex-1 truncate text-[11px] text-muted-foreground">{{ path.slice(0, Math.max(0, cut)) }}</span>
    <CountBadge v-if="count" :count="count" />
  </button>
</template>
