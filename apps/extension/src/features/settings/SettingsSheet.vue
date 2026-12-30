<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue'
import { X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import type { PrFile } from '../../lib/types'
import SettingsForm from './SettingsForm.vue'
import SettingsNav from './SettingsNav.vue'
import { SETTINGS_TABS, TAB_OF, type SettingsSectionId, type SettingsTab } from './sections'

const open = defineModel<boolean>('open', { default: false })
const { section, files } = defineProps<{ section?: SettingsSectionId; files?: PrFile[] }>()

const tab = shallowRef<SettingsTab>('general')
const title = computed(() => SETTINGS_TABS.find((t) => t.id === tab.value)!.label)
const scroller = useTemplateRef<HTMLElement>('scroller')

watch(open, (shown) => {
  if (shown) tab.value = section ? TAB_OF[section] : 'general'
})

function pick(id: SettingsTab) {
  tab.value = id
  void nextTick(() => scroller.value?.scrollTo?.({ top: 0 }))
}

// The form moves focus to the section it scrolls to, once its settings are loaded.
const keepFocusForSection = (event: Event) => {
  if (section) event.preventDefault()
}

// Menus and sheets that open this one hand focus back to their trigger outside it as they close.
const stayOpen = (event: Event) => event.preventDefault()
</script>

<template>
  <Sheet v-model:open="open">
    <!-- Built like the rest of PR Sift: what to pick from on the bar's tone, and the page beside it. Every part has the same height. -->
    <SheetContent
      side="right"
      :show-close-button="false"
      class="gap-0 overflow-hidden border bg-background shadow-overlay data-[side=right]:top-2 data-[side=right]:right-2 data-[side=right]:bottom-2 data-[side=right]:h-auto data-[side=right]:w-[calc(100%-1rem)] data-[side=right]:rounded-xl data-[side=right]:border sm:flex-row data-[side=right]:sm:max-w-[580px]"
      @open-auto-focus="keepFocusForSection"
      @focus-outside="stayOpen"
    >
      <SheetDescription class="sr-only">Changes apply right away.</SheetDescription>
      <div class="ps-bar flex shrink-0 flex-col bg-toolbar px-2 pb-2 max-sm:border-b sm:w-37 sm:border-r">
        <SheetTitle class="flex h-[52px] shrink-0 items-center px-2.5 text-[15px] leading-5 font-semibold">Settings</SheetTitle>
        <SettingsNav :current="tab" @pick="pick" />
      </div>
      <div class="flex min-h-0 min-w-0 flex-1 flex-col">
        <div class="flex h-[52px] shrink-0 items-center pr-3 pl-4 max-sm:absolute max-sm:top-0 max-sm:right-0">
          <p class="flex-1 text-[15px] leading-5 font-medium max-sm:sr-only" aria-hidden="true">{{ title }}</p>
          <SheetClose as-child>
            <Button variant="ghost" size="icon" class="size-[30px] text-muted-foreground" aria-label="Close" title="Close · Esc"
              ><X
            /></Button>
          </SheetClose>
        </div>
        <div ref="scroller" class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6">
          <SettingsForm v-model:tab="tab" :section="section" :files="files" />
        </div>
      </div>
    </SheetContent>
  </Sheet>
</template>
