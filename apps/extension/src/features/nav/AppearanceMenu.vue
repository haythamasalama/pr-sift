<script setup lang="ts">
import { onBeforeUnmount, shallowRef, watch, type Component } from 'vue'
import { Palette, PanelLeft, PanelTop } from '@lucide/vue'
import { TRACK, TRACK_ITEM } from '@/components/controls'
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

const { side = 'bottom', places = true } = defineProps<{
  side?: 'bottom' | 'top'
  /** Whether there is room for the tabs on the side. */
  places?: boolean
}>()
const open = shallowRef(false)
const { dark, themeStyle, setThemeStyle, codeTheme, setCodeTheme, tryCodeTheme, tabPlace, setTabPlace } = useAppearance()

const PLACES: { value: TabPlace; label: string; icon: Component }[] = [
  { value: 'top', label: 'Top bar', icon: PanelTop },
  { value: 'side', label: 'Sidebar', icon: PanelLeft },
]

// The tabs take this menu's button with them, so the menu closes on its way.
function moveTabs(place: TabPlace) {
  open.value = false
  void setTabPlace(place)
}

// The code behind takes on each set as the pointer or the arrow keys reach it, and goes back if none is picked.
// A theme waits for the click: it changes the menu's own font too, and the rows would move under the pointer.
const stopTrying = () => tryCodeTheme('')
watch(open, stopTrying)
onBeforeUnmount(stopTrying)

const HEADING = 'px-2 py-0 text-[13px] leading-5 font-medium text-foreground'
// What is chosen is marked the same way as anywhere else, so the ticks can go.
const CHOSEN = 'focus:bg-accent data-[state=checked]:bg-primary/10 data-[state=checked]:font-medium dark:data-[state=checked]:bg-primary/20'
const PLAIN = '[&>[data-slot=dropdown-menu-radio-item-indicator]]:hidden'
</script>

<template>
  <DropdownMenu v-model:open="open">
    <DropdownMenuTrigger as-child>
      <Button variant="ghost" size="icon" class="size-8 text-muted-foreground" aria-label="Appearance" title="Appearance">
        <Palette />
      </Button>
    </DropdownMenuTrigger>
    <!-- A choice of theme or colors leaves the menu open, so everything can be picked in one go. -->
    <DropdownMenuContent
      v-if="open"
      :side="side"
      align="end"
      :collision-padding="8"
      class="flex w-[372px] max-w-[calc(100vw-1rem)] flex-col gap-0 divide-y rounded-xl p-0 *:p-3"
      @pointerleave="stopTrying"
    >
      <DropdownMenuRadioGroup
        v-if="places"
        class="flex items-center justify-between"
        :model-value="tabPlace"
        @update:model-value="(v) => moveTabs(v as TabPlace)"
      >
        <DropdownMenuLabel :class="HEADING">Tabs</DropdownMenuLabel>
        <div class="flex" :class="TRACK">
          <DropdownMenuRadioItem
            v-for="p in PLACES"
            :key="p.value"
            :value="p.value"
            :class="[
              TRACK_ITEM,
              PLAIN,
              'gap-1.5 py-0 focus:bg-transparent focus-visible:ring-2 focus-visible:ring-ring/50 data-[state=checked]:bg-raised data-[state=checked]:font-medium data-[state=checked]:text-foreground',
            ]"
            @focus="stopTrying"
            @select.prevent
          >
            <component :is="p.icon" /> {{ p.label }}
          </DropdownMenuRadioItem>
        </div>
      </DropdownMenuRadioGroup>
      <DropdownMenuRadioGroup
        class="flex flex-col gap-2"
        :model-value="themeStyle"
        @update:model-value="(v) => setThemeStyle(v as ThemeStyle)"
      >
        <DropdownMenuLabel :class="HEADING">Theme</DropdownMenuLabel>
        <div class="grid grid-cols-5 gap-1">
          <DropdownMenuRadioItem
            v-for="t in THEME_STYLES"
            :key="t.value"
            :value="t.value"
            :class="[PLAIN, CHOSEN, 'flex-col gap-1.5 rounded-lg p-1.5 text-xs']"
            @focus="stopTrying"
            @select.prevent
          >
            <ThemeSwatch large :name="t.value" :dark="dark" /> <span class="truncate">{{ t.label }}</span>
          </DropdownMenuRadioItem>
        </div>
      </DropdownMenuRadioGroup>
      <DropdownMenuRadioGroup class="flex flex-col gap-2" :model-value="codeTheme" @update:model-value="(v) => setCodeTheme(v as string)">
        <DropdownMenuLabel :class="HEADING">Code colors</DropdownMenuLabel>
        <!-- Two columns, each read from top to bottom, as the arrow keys go. -->
        <div class="grid grid-flow-col grid-cols-2 grid-rows-7 gap-x-1">
          <DropdownMenuRadioItem
            v-for="o in CODE_THEMES"
            :key="o.value"
            :value="o.value"
            :class="[PLAIN, CHOSEN, 'h-7 gap-2.5 rounded-md px-2 py-0 text-[13px]']"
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
