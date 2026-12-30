<script setup lang="ts">
import { shallowRef } from 'vue'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import type { TabPlace } from '../../lib/types'
import { useAppearance } from '../appearance/useAppearance'
import TabsPlaceIcon from './TabsPlaceIcon.vue'

const { tabPlace, setTabPlace } = useAppearance()
const open = shallowRef(false)
const PLACES: { value: TabPlace; label: string }[] = [
  { value: 'top', label: 'Top bar' },
  { value: 'side', label: 'Sidebar' },
]
</script>

<template>
  <Popover v-model:open="open">
    <PopoverTrigger as-child>
      <Button
        variant="ghost"
        size="icon"
        class="size-[30px] text-muted-foreground"
        aria-label="Top bar or sidebar"
        title="Top bar or sidebar"
      >
        <TabsPlaceIcon :place="tabPlace" class="size-4" />
      </Button>
    </PopoverTrigger>
    <PopoverContent
      v-if="open"
      :side="tabPlace === 'side' ? 'right' : 'bottom'"
      align="end"
      class="flex w-auto flex-row gap-3 p-3"
      role="radiogroup"
      aria-label="Top bar or sidebar"
    >
      <label v-for="p in PLACES" :key="p.value" class="group/place flex cursor-pointer flex-col items-center gap-1.5 text-xs">
        <input
          type="radio"
          name="ps-tab-place"
          class="peer sr-only"
          :value="p.value"
          :checked="tabPlace === p.value"
          @change="setTabPlace(p.value)"
        />
        <!-- A small drawing of PR Sift with the tabs in that place. -->
        <span
          aria-hidden="true"
          class="flex h-[60px] w-[92px] overflow-hidden rounded-lg border bg-background peer-checked:border-ring peer-checked:ring-1 peer-checked:ring-ring peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50"
          :class="p.value === 'top' ? 'flex-col' : ''"
        >
          <span
            class="flex shrink-0 items-center gap-1 bg-accent"
            :class="p.value === 'top' ? 'h-3.5 border-b px-1.5' : 'w-4 flex-col border-r py-1.5'"
          >
            <span class="size-1.5 rounded-[2px] bg-foreground/55" />
            <span
              v-for="i in 3"
              :key="i"
              class="rounded-[2px]"
              :class="[p.value === 'top' ? 'h-1.5 w-4' : 'size-2', i === 1 ? 'bg-foreground/45' : 'bg-foreground/15']"
            />
          </span>
          <span class="flex min-h-0 flex-1">
            <span class="flex w-6 flex-col gap-1 border-r p-1.5">
              <span v-for="i in 4" :key="i" class="h-0.5 shrink-0 rounded-full bg-foreground/15" />
            </span>
            <span class="flex flex-1 flex-col gap-1 p-1.5">
              <span v-for="w in ['w-3/4', 'w-full', 'w-1/2', 'w-5/6']" :key="w" class="h-0.5 rounded-full bg-foreground/15" :class="w" />
            </span>
          </span>
        </span>
        <span class="text-muted-foreground peer-checked:font-medium peer-checked:text-foreground">{{ p.label }}</span>
      </label>
    </PopoverContent>
  </Popover>
</template>
