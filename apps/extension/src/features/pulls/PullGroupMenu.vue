<script setup lang="ts">
import { computed } from 'vue'
import { Layers } from '@lucide/vue'
import type { PullGrouping, PullScope } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { TOOL } from './controls'
import { GROUPINGS } from './usePullView'

const { scope } = defineProps<{ scope: PullScope }>()
const model = defineModel<PullGrouping>({ required: true })
const label = computed(() => GROUPINGS[scope].find((g) => g.value === model.value)?.label)
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <Button size="xs" variant="ghost" :class="TOOL" :title="`Grouped by ${label?.toLowerCase()}`"><Layers /> Group</Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" class="w-40">
      <DropdownMenuRadioGroup :model-value="model" @update:model-value="(v) => (model = v as PullGrouping)">
        <DropdownMenuRadioItem v-for="g in GROUPINGS[scope]" :key="g.value" :value="g.value">{{ g.label }}</DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
