<script setup lang="ts">
import { onBeforeUnmount, shallowRef, watch } from 'vue'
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
import type { FileIcons, TabPlace, ThemeStyle } from '../../lib/types'
import CodeThemeDots from '../appearance/CodeThemeDots.vue'
import ThemeSwatch from '../appearance/ThemeSwatch.vue'
import { CODE_THEMES, FILE_ICONS, THEME_STYLES, useAppearance } from '../appearance/useAppearance'
import FileIcon from '../icons/FileIcon.vue'
import PlacePicture from './PlacePicture.vue'

const { side = 'bottom', places = true } = defineProps<{
  side?: 'bottom' | 'top'
  /** Whether there is room for the tabs on the side. */
  places?: boolean
}>()
const open = shallowRef(false)
const { dark, themeStyle, setThemeStyle, codeTheme, setCodeTheme, tryCodeTheme, fileIcons, setFileIcons, tabPlace, setTabPlace } =
  useAppearance()

const PLACES: { value: TabPlace; label: string }[] = [
  { value: 'top', label: 'Top bar' },
  { value: 'side', label: 'Sidebar' },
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
      class="flex w-[568px] max-w-[calc(100vw-1rem)] flex-col gap-0 divide-y rounded-xl p-0 *:p-3"
      @pointerleave="stopTrying"
    >
      <DropdownMenuRadioGroup
        v-if="places"
        class="flex flex-col gap-2.5"
        :model-value="tabPlace"
        @update:model-value="(v) => moveTabs(v as TabPlace)"
      >
        <DropdownMenuLabel :class="HEADING">Tabs</DropdownMenuLabel>
        <div class="grid grid-cols-2 gap-3.5 px-2">
          <DropdownMenuRadioItem
            v-for="p in PLACES"
            :key="p.value"
            :value="p.value"
            :class="[PLAIN, 'group/place flex-col gap-2 p-0 text-[13px] focus:bg-transparent data-[state=checked]:font-medium']"
            @focus="stopTrying"
            @select.prevent
          >
            <PlacePicture
              :place="p.value"
              class="group-focus-visible/place:ring-2 group-focus-visible/place:ring-ring/50 group-data-[state=checked]/place:ring-2 group-data-[state=checked]/place:ring-foreground/25 group-data-[state=checked]/place:ring-offset-2 group-data-[state=checked]/place:ring-offset-popover"
            />
            <span class="flex h-5 items-center gap-1.5"><Check v-if="tabPlace === p.value" class="size-3.5" />{{ p.label }}</span>
          </DropdownMenuRadioItem>
        </div>
      </DropdownMenuRadioGroup>
      <DropdownMenuRadioGroup
        class="flex flex-col gap-1.5"
        :model-value="themeStyle"
        @update:model-value="(v) => setThemeStyle(v as ThemeStyle)"
      >
        <DropdownMenuLabel :class="HEADING">Theme</DropdownMenuLabel>
        <!-- Columns, each read from top to bottom, as the arrow keys go: three where there is room, so the menu stays short. -->
        <div class="grid grid-flow-col grid-cols-2 grid-rows-6 gap-x-1 gap-y-0.5 min-[600px]:grid-cols-3 min-[600px]:grid-rows-4">
          <DropdownMenuRadioItem
            v-for="t in THEME_STYLES"
            :key="t.value"
            :value="t.value"
            :class="[PLAIN, CHOSEN, 'h-11 gap-3 rounded-lg px-2 py-0 text-[13px]']"
            @focus="stopTrying"
            @select.prevent
          >
            <ThemeSwatch large :name="t.value" :dark="dark" /> <span class="truncate">{{ t.label }}</span>
          </DropdownMenuRadioItem>
        </div>
      </DropdownMenuRadioGroup>
      <DropdownMenuRadioGroup
        class="flex flex-col gap-1.5"
        :model-value="fileIcons"
        @update:model-value="(v) => setFileIcons(v as FileIcons)"
      >
        <DropdownMenuLabel :class="HEADING">File icons</DropdownMenuLabel>
        <div class="grid grid-cols-3 gap-x-1">
          <DropdownMenuRadioItem
            v-for="i in FILE_ICONS"
            :key="i.value"
            :value="i.value"
            :class="[PLAIN, CHOSEN, 'h-9 gap-2.5 rounded-lg px-2 py-0 text-[13px]']"
            @focus="stopTrying"
            @select.prevent
          >
            <span class="flex shrink-0 items-center gap-1.5"
              ><FileIcon path="app" folder :set="i.value" /><FileIcon path="Cart.vue" :set="i.value"
            /></span>
            <span class="truncate">{{ i.label }}</span>
          </DropdownMenuRadioItem>
        </div>
      </DropdownMenuRadioGroup>
      <DropdownMenuRadioGroup class="flex flex-col gap-1.5" :model-value="codeTheme" @update:model-value="(v) => setCodeTheme(v as string)">
        <DropdownMenuLabel :class="HEADING">Code colors</DropdownMenuLabel>
        <div class="grid grid-flow-col grid-cols-2 grid-rows-7 gap-x-1 min-[600px]:grid-cols-3 min-[600px]:grid-rows-5">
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
