<script lang="ts">
import { shallowRef } from 'vue'

type Part = 'theme' | 'code' | 'icons'
const PARTS: { value: Part; label: string }[] = [
  { value: 'theme', label: 'Theme' },
  { value: 'code', label: 'Code colors' },
  { value: 'icons', label: 'File icons' },
]
/** The list that was open last, for as long as the page lives: the menu is drawn again each time the tabs move. */
const part = shallowRef<Part>('theme')
</script>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, useTemplateRef, watch } from 'vue'
import { Palette } from '@lucide/vue'
import { TRACK, TRACK_ITEM } from '@/components/controls'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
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
const list = useTemplateRef<HTMLElement>('list')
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
watch([open, part], stopTrying)
onBeforeUnmount(stopTrying)

// A list opens at what is on now, which can be its last row. After a pick it stays where it is.
watch(
  [list, part],
  async () => {
    await nextTick()
    const box = list.value
    const on = box?.querySelector<HTMLElement>('[data-state=checked]')
    if (box && on) box.scrollTop = on.offsetTop - (box.clientHeight - on.offsetHeight) / 2
  },
  { flush: 'post' },
)

/** Left and Right, on the switch: the part beside this one. */
function step(event: KeyboardEvent, by: 1 | -1) {
  const next = PARTS[PARTS.findIndex((p) => p.value === part.value) + by]
  if (!next) return
  part.value = next.value
  const here = event.currentTarget as HTMLElement
  const beside = by === 1 ? here.nextElementSibling : here.previousElementSibling
  if (beside instanceof HTMLElement) beside.focus()
}

// What is chosen is marked the same way as anywhere else, so the ticks can go.
const PLAIN = '[&>[data-slot=dropdown-menu-radio-item-indicator]]:hidden'
const ITEM = [
  PLAIN,
  'gap-2 rounded-md py-0 pr-1.5 pl-[5px] text-[12.5px] focus:bg-accent data-[state=checked]:ps-chosen data-[state=checked]:font-medium',
]
const ROW = [ITEM, 'h-[30px] w-[260px] shrink-0']
/** Every sample stands in the same small tile, so all of them are on one line under the drawing of the top bar. */
const TILE = 'flex h-6 w-14 shrink-0 items-center justify-center rounded-[min(var(--radius),7px)] border border-(--outline) bg-background'
</script>

<template>
  <DropdownMenu v-model:open="open">
    <DropdownMenuTrigger as-child>
      <Button
        variant="ghost"
        size="icon"
        class="size-8 text-muted-foreground aria-expanded:ps-chosen"
        aria-label="Appearance"
        title="Appearance"
      >
        <Palette />
      </Button>
    </DropdownMenuTrigger>
    <!-- Always the same size, however many themes there are: the one list scrolls. A pick leaves the menu open, so everything can be
         picked in one go. -->
    <DropdownMenuContent
      v-if="open"
      :side="side"
      align="end"
      :side-offset="9"
      :align-offset="side === 'top' ? -33 : 0"
      :collision-padding="8"
      class="flex w-[272px] flex-col gap-0 overflow-hidden rounded-[min(calc(var(--radius)+4px),14px)] border-0 p-1.5 ring-1 ring-popover-ring"
      @pointerleave="stopTrying"
    >
      <DropdownMenuRadioGroup
        v-if="places"
        class="-mx-1.5 mb-1.5 grid shrink-0 grid-cols-2 gap-1 border-b px-1.5 pb-1.5"
        aria-label="Tabs"
        :model-value="tabPlace"
        @update:model-value="(v) => moveTabs(v as TabPlace)"
      >
        <DropdownMenuRadioItem
          v-for="p in PLACES"
          :key="p.value"
          :value="p.value"
          :class="[ITEM, 'h-[42px]']"
          @focus="stopTrying"
          @select.prevent
        >
          <PlacePicture :place="p.value" /> <span class="truncate">{{ p.label }}</span>
        </DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
      <DropdownMenuRadioGroup
        :class="[TRACK, 'mb-1.5 flex h-8 shrink-0']"
        aria-label="What to change"
        :model-value="part"
        @update:model-value="(v) => (part = v as Part)"
      >
        <DropdownMenuRadioItem
          v-for="p in PARTS"
          :key="p.value"
          :value="p.value"
          :class="[
            PLAIN,
            TRACK_ITEM,
            'flex-1 justify-center px-2 py-0 text-[12.5px] whitespace-nowrap focus:text-foreground data-[state=checked]:bg-raised data-[state=checked]:font-medium data-[state=checked]:text-foreground',
          ]"
          @focus="stopTrying"
          @select.prevent
          @keydown.left.prevent.stop="step($event, -1)"
          @keydown.right.prevent.stop="step($event, 1)"
        >
          {{ p.label }}
        </DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
      <!-- It reaches the menu's edge, so a scrollbar lies beside the rows and not over them. -->
      <div
        ref="list"
        class="relative -mr-1.5 h-[202px] min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain [scrollbar-width:thin]"
        data-list
      >
        <DropdownMenuRadioGroup
          v-if="part === 'theme'"
          class="flex flex-col gap-px"
          aria-label="Theme"
          :model-value="themeStyle"
          @update:model-value="(v) => setThemeStyle(v as ThemeStyle)"
        >
          <DropdownMenuRadioItem v-for="t in THEME_STYLES" :key="t.value" :value="t.value" :class="ROW" @select.prevent>
            <ThemeSwatch :name="t.value" :dark="dark" /> <span class="truncate">{{ t.label }}</span>
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuRadioGroup
          v-else-if="part === 'code'"
          class="flex flex-col gap-px"
          aria-label="Code colors"
          :model-value="codeTheme"
          @update:model-value="(v) => setCodeTheme(v as string)"
        >
          <DropdownMenuRadioItem
            v-for="o in CODE_THEMES"
            :key="o.value"
            :value="o.value"
            :class="ROW"
            @focus="tryCodeTheme(o.value)"
            @select.prevent
          >
            <span :class="TILE"><CodeThemeDots :name="o.value" class="gap-1!" /></span> <span class="truncate">{{ o.label }}</span>
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuRadioGroup
          v-else
          class="flex flex-col gap-px"
          aria-label="File icons"
          :model-value="fileIcons"
          @update:model-value="(v) => setFileIcons(v as FileIcons)"
        >
          <DropdownMenuRadioItem v-for="i in FILE_ICONS" :key="i.value" :value="i.value" :class="ROW" @select.prevent>
            <span :class="[TILE, 'gap-[7px]']"
              ><FileIcon path="docs" folder :set="i.value" class="size-4!" /><FileIcon path="Cart.vue" :set="i.value" class="size-4!"
            /></span>
            <span class="truncate">{{ i.label }}</span>
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </div>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
