<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { ChevronDown } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import CodeThemeDots from '../appearance/CodeThemeDots.vue'
import { CODE_THEMES } from '../appearance/useAppearance'

const model = defineModel<string>({ required: true })
const open = shallowRef(false)
const current = computed(() => CODE_THEMES.find((o) => o.value === model.value)?.label ?? model.value)
</script>

<template>
  <DropdownMenu v-model:open="open">
    <DropdownMenuTrigger as-child>
      <Button variant="outline" class="set-b set-select" aria-label="Code colors">
        <CodeThemeDots :name="model" class="set-dots" />
        <span>{{ current }}</span>
        <ChevronDown />
      </Button>
    </DropdownMenuTrigger>
    <!-- Mounted only while open: a closed menu would leave its portal anchors in the page. It opens over the sample, never past the
         end of the window. -->
    <DropdownMenuContent v-if="open" side="top" align="end" class="set-menu set-menu-up">
      <DropdownMenuRadioGroup :model-value="model" @update:model-value="(v) => (model = v as string)">
        <DropdownMenuRadioItem v-for="o in CODE_THEMES" :key="o.value" :value="o.value" class="set-item">
          <CodeThemeDots :name="o.value" class="set-dots" /> {{ o.label }}
        </DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
