<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue'
import { Check, Palette } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { TabPlace, ThemeStyle } from '../../lib/types'
import CodeThemeDots from '../appearance/CodeThemeDots.vue'
import ThemeSwatch from '../appearance/ThemeSwatch.vue'
import { CODE_THEMES, THEME_STYLES, useAppearance } from '../appearance/useAppearance'
import PlacePicture from './PlacePicture.vue'

const { side = 'bottom', places = true } = defineProps<{
  side?: 'bottom' | 'top'
  /** Whether there is room for the tabs on the side. */
  places?: boolean
}>()
const open = defineModel<boolean>('open', { default: false })
const { dark, themeStyle, setThemeStyle, codeTheme, setCodeTheme, tryCodeTheme, tabPlace, setTabPlace } = useAppearance()

const PLACES: { value: TabPlace; label: string }[] = [
  { value: 'top', label: 'Top bar' },
  { value: 'side', label: 'Sidebar' },
]

// The code behind takes on each set as the pointer or the arrow keys reach it, and goes back if none is picked.
// A theme waits for the click: it changes the menu's own font too, and the rows would move under the pointer.
const stopTrying = () => tryCodeTheme('')
watch(open, stopTrying)
onBeforeUnmount(stopTrying)

const HEADING = 'px-2 pt-0 pb-1 text-xs leading-[18px] font-medium text-muted-foreground'
</script>

<template>
  <DropdownMenu v-model:open="open">
    <DropdownMenuTrigger as-child>
      <Button variant="ghost" size="icon" class="size-8 text-muted-foreground" aria-label="Appearance" title="Appearance">
        <Palette />
      </Button>
    </DropdownMenuTrigger>
    <!-- A choice leaves the menu open, so everything can be picked in one go. -->
    <DropdownMenuContent
      v-if="open"
      :side="side"
      align="end"
      class="flex w-[392px] max-w-[calc(100vw-1rem)] flex-col gap-4 rounded-xl px-3 pt-4 pb-3"
      @pointerleave="stopTrying"
    >
      <DropdownMenuRadioGroup v-if="places" :model-value="tabPlace" @update:model-value="(v) => setTabPlace(v as TabPlace)">
        <DropdownMenuLabel :class="HEADING">Tabs</DropdownMenuLabel>
        <div class="grid grid-cols-2 gap-3.5 px-2 pt-1">
          <DropdownMenuRadioItem
            v-for="p in PLACES"
            :key="p.value"
            :value="p.value"
            class="group/place flex-col gap-2 p-0 text-[13px] text-muted-foreground focus:bg-transparent data-[state=checked]:text-foreground [&>[data-slot=dropdown-menu-radio-item-indicator]]:hidden"
            @focus="stopTrying"
            @select.prevent
          >
            <PlacePicture
              :place="p.value"
              class="group-data-[state=checked]/place:ring-2 group-data-[state=checked]/place:ring-foreground/25 group-data-[state=checked]/place:ring-offset-2 group-data-[state=checked]/place:ring-offset-popover group-focus-visible/place:ring-2 group-focus-visible/place:ring-ring/50"
            />
            <span class="flex h-5 items-center gap-1.5"><Check v-if="tabPlace === p.value" class="size-3.5" />{{ p.label }}</span>
          </DropdownMenuRadioItem>
        </div>
      </DropdownMenuRadioGroup>
      <DropdownMenuRadioGroup :model-value="themeStyle" @update:model-value="(v) => setThemeStyle(v as ThemeStyle)">
        <DropdownMenuLabel :class="HEADING">Theme</DropdownMenuLabel>
        <!-- Two columns, each read from top to bottom, as the arrow keys go. -->
        <div class="grid grid-flow-col grid-cols-2 grid-rows-3 gap-x-1.5">
          <DropdownMenuRadioItem
            v-for="t in THEME_STYLES"
            :key="t.value"
            :value="t.value"
            class="h-9 gap-2.5 rounded-lg text-[13px]"
            @focus="stopTrying"
            @select.prevent
          >
            <ThemeSwatch :name="t.value" :dark="dark" /> <span class="truncate">{{ t.label }}</span>
          </DropdownMenuRadioItem>
        </div>
      </DropdownMenuRadioGroup>
      <DropdownMenuRadioGroup :model-value="codeTheme" @update:model-value="(v) => setCodeTheme(v as string)">
        <DropdownMenuLabel :class="HEADING">Code colors</DropdownMenuLabel>
        <div class="grid grid-flow-col grid-cols-2 grid-rows-7 gap-x-1.5">
          <DropdownMenuRadioItem
            v-for="o in CODE_THEMES"
            :key="o.value"
            :value="o.value"
            class="h-7 gap-2.5 rounded-lg py-0 text-[13px]"
            @focus="tryCodeTheme(o.value)"
            @select.prevent
          >
            <CodeThemeDots :name="o.value" /> <span class="truncate">{{ o.label }}</span>
          </DropdownMenuRadioItem>
        </div>
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
