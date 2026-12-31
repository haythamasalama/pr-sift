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
import type { ThemeStyle } from '../../lib/types'
import ThemeSwatch from '../appearance/ThemeSwatch.vue'
import { THEME_STYLES } from '../appearance/useAppearance'

// A menu has no element of its own, so what is set on this one goes to its button.
defineOptions({ inheritAttrs: false })

const { dark } = defineProps<{ dark: boolean }>()
const model = defineModel<ThemeStyle>({ required: true })
const open = shallowRef(false)
const current = computed(() => THEME_STYLES.find((t) => t.value === model.value)?.label ?? model.value)
</script>

<template>
  <DropdownMenu v-model:open="open">
    <DropdownMenuTrigger as-child>
      <Button variant="outline" class="set-b set-select" aria-label="Theme" v-bind="$attrs">
        <ThemeSwatch :name="model" :dark="dark" class="set-swatch" />
        <span>{{ current }}</span>
        <ChevronDown />
      </Button>
    </DropdownMenuTrigger>
    <!-- Mounted only while open: a closed menu would leave its portal anchors in the page. -->
    <DropdownMenuContent v-if="open" align="end" class="set-menu">
      <DropdownMenuRadioGroup :model-value="model" @update:model-value="(v) => (model = v as ThemeStyle)">
        <DropdownMenuRadioItem v-for="t in THEME_STYLES" :key="t.value" :value="t.value" class="set-item">
          <ThemeSwatch :name="t.value" :dark="dark" class="set-swatch" /> {{ t.label }}
        </DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
