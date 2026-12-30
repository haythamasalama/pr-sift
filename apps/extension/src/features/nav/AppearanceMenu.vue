<script setup lang="ts">
import { onBeforeUnmount, shallowRef, watch } from 'vue'
import { Palette } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { ThemeStyle } from '../../lib/types'
import CodeThemeDots from '../appearance/CodeThemeDots.vue'
import ThemeSwatch from '../appearance/ThemeSwatch.vue'
import { CODE_THEMES, THEME_STYLES, useAppearance } from '../appearance/useAppearance'

const { side = 'bottom' } = defineProps<{ side?: 'bottom' | 'right' }>()
const { dark, themeStyle, setThemeStyle, codeTheme, setCodeTheme, tryCodeTheme } = useAppearance()
const open = shallowRef(false)

// The code behind takes on each set as the pointer or the arrow keys reach it, and goes back if none is picked.
// A theme waits for the click: it changes the menu's own font too, and the rows would move under the pointer.
const stopTrying = () => tryCodeTheme('')
watch(open, stopTrying)
onBeforeUnmount(stopTrying)
</script>

<template>
  <DropdownMenu v-model:open="open">
    <DropdownMenuTrigger as-child>
      <Button
        variant="ghost"
        size="icon"
        class="size-[30px] text-muted-foreground"
        aria-label="Theme and code colors"
        title="Theme and code colors"
      >
        <Palette />
      </Button>
    </DropdownMenuTrigger>
    <!-- A choice leaves the menu open, so a theme and code colours can be picked together. -->
    <DropdownMenuContent v-if="open" :side="side" align="end" class="w-96 max-w-[calc(100vw-1rem)]" @pointerleave="stopTrying">
      <DropdownMenuRadioGroup :model-value="themeStyle" @update:model-value="(v) => setThemeStyle(v as ThemeStyle)">
        <DropdownMenuLabel class="text-xs font-medium text-muted-foreground">Theme</DropdownMenuLabel>
        <!-- Two columns, each read from top to bottom, as the arrow keys go. -->
        <div class="grid grid-flow-col grid-cols-2 grid-rows-3">
          <DropdownMenuRadioItem v-for="t in THEME_STYLES" :key="t.value" :value="t.value" @focus="stopTrying" @select.prevent>
            <ThemeSwatch :name="t.value" :dark="dark" /> <span class="truncate">{{ t.label }}</span>
          </DropdownMenuRadioItem>
        </div>
      </DropdownMenuRadioGroup>
      <DropdownMenuSeparator />
      <DropdownMenuRadioGroup :model-value="codeTheme" @update:model-value="(v) => setCodeTheme(v as string)">
        <DropdownMenuLabel class="text-xs font-medium text-muted-foreground">Code colors</DropdownMenuLabel>
        <div class="grid grid-flow-col grid-cols-2 grid-rows-7">
          <DropdownMenuRadioItem v-for="o in CODE_THEMES" :key="o.value" :value="o.value" @focus="tryCodeTheme(o.value)" @select.prevent>
            <CodeThemeDots :name="o.value" /> <span class="truncate">{{ o.label }}</span>
          </DropdownMenuRadioItem>
        </div>
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
