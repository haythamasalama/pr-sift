<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { ChevronDown } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { ThemeStyle } from '../../lib/types'
import { DEFAULTS } from '../../lib/settings'
import { THEME_STYLES, themeAttrs } from '../appearance/useAppearance'

const { dark } = defineProps<{ dark: boolean }>()
const model = defineModel<ThemeStyle>({ required: true })
const open = shallowRef(false)
const current = computed(() => THEME_STYLES.find((t) => t.value === model.value)?.label ?? model.value)
</script>

<template>
  <DropdownMenu v-model:open="open">
    <DropdownMenuTrigger as-child>
      <Button variant="outline" class="w-60 justify-start font-normal" aria-label="Theme">
        <span
          class="ps-root flex h-5 w-9 shrink-0 items-center justify-center gap-0.5 rounded-[3px] border bg-background"
          style="z-index: auto"
          :class="{ dark }"
          v-bind="themeAttrs(model)"
          aria-hidden="true"
          ><span class="h-1.5 w-2.5 rounded-[2px] border bg-muted" /><span class="h-1.5 w-3 rounded-[2px] bg-primary"
        /></span>
        <span class="flex-1 text-left">{{ current }}</span>
        <ChevronDown class="text-muted-foreground" />
      </Button>
    </DropdownMenuTrigger>
    <!-- Mounted only while open: a closed menu would leave its portal anchors in the page. -->
    <DropdownMenuContent v-if="open" align="end" class="w-(--reka-dropdown-menu-trigger-width)">
      <DropdownMenuRadioGroup :model-value="model" @update:model-value="(v) => (model = v as ThemeStyle)">
        <template v-for="(t, i) in THEME_STYLES" :key="t.value">
          <DropdownMenuSeparator v-if="t.palette && !THEME_STYLES[i - 1]?.palette" />
          <DropdownMenuRadioItem :value="t.value" :title="t.hint">
            <span
              class="ps-root flex h-5 w-9 shrink-0 items-center justify-center gap-0.5 rounded-[3px] border bg-background"
              style="z-index: auto"
              :class="{ dark }"
              v-bind="themeAttrs(t.value)"
              aria-hidden="true"
            >
              <span class="h-1.5 w-2.5 rounded-[2px] border bg-muted" /><span class="h-1.5 w-3 rounded-[2px] bg-primary" />
            </span>
            <span class="flex-1">{{ t.label }}</span>
            <span v-if="t.value === DEFAULTS.themeStyle" class="text-xs text-muted-foreground">Default</span>
          </DropdownMenuRadioItem>
        </template>
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
