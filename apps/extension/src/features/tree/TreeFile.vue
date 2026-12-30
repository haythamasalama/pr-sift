<script setup lang="ts">
import { inject } from 'vue'
import { Checkbox } from '@/components/ui/checkbox'
import type { PrFile } from '../../lib/types'
import { useAppearance } from '../appearance/useAppearance'
import FileIcon from '../icons/FileIcon.vue'
import FileStatusIcon from '../diff/FileStatusIcon.vue'
import { treeOpenFileKey } from './expandContext'
import { useFreshness } from '../review/freshness'
import { VIEWED_CHECK, VIEWED_NAME } from './viewedCheck'

const { file, viewed } = defineProps<{ file: PrFile; viewed: boolean }>()
const emit = defineEmits<{ select: []; toggle: [value: boolean] }>()
const openFile = inject(treeOpenFileKey, null)
const fresh = useFreshness(() => file)
const { fileIcons } = useAppearance()

function select() {
  if (openFile) openFile.value = file.filename
  emit('select')
}
</script>

<template>
  <div
    :data-leave="file.filename"
    class="group flex h-7 items-center gap-1.5 rounded-sm pr-1.5 pl-6 hover:bg-accent"
    :class="[viewed ? VIEWED_NAME : '', openFile === file.filename ? 'bg-accent font-semibold hover:bg-accent' : '']"
  >
    <Checkbox
      :class="VIEWED_CHECK"
      :model-value="viewed"
      :title="viewed ? 'Viewed. Click to mark as not viewed' : 'Mark as viewed'"
      :aria-label="viewed ? 'Viewed' : 'Mark as viewed'"
      @update:model-value="(v) => emit('toggle', v === true)"
    />
    <button type="button" class="flex min-w-0 flex-1 items-center gap-1.5 text-left" :title="file.filename" @click="select">
      <FileStatusIcon v-if="fileIcons === 'plain'" :status="file.status" decorative class="size-3" />
      <FileIcon v-else :path="file.filename" />
      <span class="truncate">{{ file.filename.split('/').pop() }}</span>
      <span
        v-if="fresh === 'updated'"
        class="size-1.5 shrink-0 rounded-full bg-attention"
        title="Changed since last view"
        aria-label="Changed since last view"
      />
      <!-- Beside the file's own icon it would be one mark too many before the name. -->
      <FileStatusIcon v-if="fileIcons !== 'plain'" :status="file.status" decorative class="ml-auto size-3" />
    </button>
  </div>
</template>
