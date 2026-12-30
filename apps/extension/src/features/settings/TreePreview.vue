<script setup lang="ts">
import { computed } from 'vue'
import { ChevronDown } from '@lucide/vue'
import FileIcon from '../icons/FileIcon.vue'

const { indent, guides, bare = false } = defineProps<{ indent: number; guides: boolean; bare?: boolean }>()

const level = computed(() => ({ paddingLeft: `${indent}px` }))
const line = computed(() => (guides ? '' : 'border-transparent'))
</script>

<template>
  <!-- Drawn like the review's file tree: a chevron and a folder per level, the file picked at the bottom. -->
  <div class="overflow-hidden p-1.5 text-xs" :class="bare ? '' : 'w-50 rounded-lg border bg-muted/40'" aria-hidden="true">
    <p class="flex h-6 items-center gap-1 px-1"><ChevronDown class="size-3 text-muted-foreground" /><FileIcon path="src" folder />src</p>
    <div class="ml-2.5 border-l" :class="line" :style="level">
      <p class="flex h-6 items-center gap-1 px-1">
        <ChevronDown class="size-3 text-muted-foreground" /><FileIcon path="Domain" folder />Domain
      </p>
      <div class="ml-2.5 border-l" :class="line" :style="level">
        <p class="flex h-6 items-center gap-1 px-1">
          <ChevronDown class="size-3 text-muted-foreground" /><FileIcon path="Billing" folder />Billing
        </p>
        <div class="ml-2.5 border-l" :class="line" :style="level">
          <p class="flex h-6 min-w-0 items-center gap-1.5 rounded-md bg-accent px-1.5 font-medium text-accent-foreground">
            <FileIcon path="Invoice.php" /><span class="truncate">Invoice.php</span>
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
