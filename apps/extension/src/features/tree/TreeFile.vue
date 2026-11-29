<script setup lang="ts">
import { inject } from 'vue'
import { Checkbox } from '@/components/ui/checkbox'
import type { PrFile } from '../../lib/types'
import FileStatusIcon from '../diff/FileStatusIcon.vue'
import { treeOpenFileKey } from './expandContext'
import { useFreshness } from '../review/freshness'

const { file, viewed } = defineProps<{ file: PrFile; viewed: boolean }>()
const emit = defineEmits<{ select: []; toggle: [value: boolean] }>()
const openFile = inject(treeOpenFileKey, null)
const fresh = useFreshness(() => file)

function select() {
  if (openFile) openFile.value = file.filename
  emit('select')
}
</script>

<template>
  <div
    :data-leave="file.filename"
    class="group flex h-7 items-center gap-1.5 rounded-sm pr-1.5 pl-6 hover:bg-accent"
    :class="[
      viewed ? 'text-muted-foreground' : '',
      fresh === 'updated' ? 'bg-attention/10' : '',
      openFile === file.filename ? 'bg-accent font-semibold hover:bg-accent' : '',
    ]"
  >
    <Checkbox
      class="size-3.5 after:inset-0"
      :class="fresh === 'updated' ? 'border-attention' : ''"
      :model-value="viewed"
      :title="viewed ? 'Viewed. Click to mark as not viewed' : 'Mark as viewed'"
      :aria-label="viewed ? 'Viewed' : 'Mark as viewed'"
      @update:model-value="(v) => emit('toggle', v === true)"
    />
    <button type="button" class="flex min-w-0 flex-1 items-center gap-1.5 text-left" :title="file.filename" @click="select">
      <FileStatusIcon :status="file.status" decorative class="size-3" />
      <span class="truncate">{{ file.filename.split('/').pop() }}</span>
    </button>
    <span
      v-if="fresh"
      class="shrink-0 text-[10px] font-medium"
      :class="fresh === 'updated' ? 'text-attention' : 'text-success'"
      :title="fresh === 'updated' ? 'Changed since you viewed it' : 'New in this pull request since you opened it'"
      >{{ fresh }}</span
    >
  </div>
</template>
