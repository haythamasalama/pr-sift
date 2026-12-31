<script setup lang="ts">
import { computed } from 'vue'
import { EyeOff, SquareArrowRight, SquareDot, SquareMinus, SquarePlus } from '@lucide/vue'
import { matcher } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import type { PrFile } from '../../lib/types'
import PathChips from './PathChips.vue'
import { sectionElementId } from './sections'

const { files } = defineProps<{ files?: PrFile[] }>()
const paths = defineModel<string[]>('paths', { required: true })
const statuses = defineModel<string[]>('statuses', { required: true })

const KINDS = [
  { value: 'added', label: 'Added', icon: SquarePlus, tone: 'text-add-fg' },
  { value: 'modified', label: 'Modified', icon: SquareDot, tone: 'text-attention' },
  { value: 'removed', label: 'Deleted', icon: SquareMinus, tone: 'text-del-fg' },
  { value: 'renamed', label: 'Renamed', icon: SquareArrowRight, tone: '' },
]

const count = computed(() => {
  if (!files) return 0
  const byPath = matcher(paths.value)
  return files.filter((f) => byPath(f.filename) || statuses.value.includes(f.status)).length
})

function toggle(status: string) {
  statuses.value = statuses.value.includes(status) ? statuses.value.filter((s) => s !== status) : [...statuses.value, status]
}
</script>

<template>
  <div :id="sectionElementId('hidden')" class="contents" data-section="hidden">
    <div class="set-head">
      <h3 class="set-h" tabindex="-1">Always hidden</h3>
      <span v-if="count" class="set-quiet">Hides {{ count }} file{{ count === 1 ? '' : 's' }} here</span>
    </div>
    <div class="set-card set-card-pad">
      <PathChips v-model="paths" label="Hidden paths" add-label="Add a path to hide" />
      <div class="set-chips set-kinds">
        <span class="set-quiet">Also hide</span>
        <Button
          v-for="kind in KINDS"
          :id="`settings-status-${kind.value}`"
          :key="kind.value"
          variant="outline"
          class="set-chip set-chip-big set-kind"
          :aria-pressed="statuses.includes(kind.value)"
          @click="toggle(kind.value)"
        >
          <EyeOff v-if="statuses.includes(kind.value)" /><component :is="kind.icon" v-else :class="kind.tone" />
          <span>{{ kind.label }}</span>
        </Button>
      </div>
    </div>
  </div>
</template>
