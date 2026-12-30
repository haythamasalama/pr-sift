<script setup lang="ts">
import { nextTick, shallowRef, useTemplateRef, watch } from 'vue'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import type { PrFile } from '../../lib/types'
import SettingsForm from './SettingsForm.vue'
import SettingsNav from './SettingsNav.vue'
import { TAB_OF, type SettingsSectionId, type SettingsTab } from './sections'

const open = defineModel<boolean>('open', { default: false })
const { section, files } = defineProps<{ section?: SettingsSectionId; files?: PrFile[] }>()

const tab = shallowRef<SettingsTab>('general')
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

<!-- As tall as the part that is open, so no part is half empty, and never taller than the screen. The list beside it does not move. -->
<template>
  <Sheet v-model:open="open">
    <SheetContent
      side="right"
      class="gap-0 overflow-hidden border bg-background shadow-xl data-[side=right]:top-2 data-[side=right]:right-2 data-[side=right]:bottom-auto data-[side=right]:h-auto data-[side=right]:max-h-[calc(100%-1rem)] data-[side=right]:sm:min-h-[26rem] data-[side=right]:w-[calc(100%-1rem)] data-[side=right]:rounded-xl data-[side=right]:border data-[side=right]:sm:max-w-[820px]"
      @open-auto-focus="keepFocusForSection"
      @focus-outside="stayOpen"
    >
      <SheetHeader class="border-b pr-12">
        <SheetTitle>Settings</SheetTitle>
        <SheetDescription class="text-xs">Changes apply right away.</SheetDescription>
      </SheetHeader>
      <div class="flex min-h-0 flex-1 flex-col sm:flex-row">
        <SettingsNav :current="tab" class="shrink-0 bg-sidebar p-2 sm:w-44 sm:p-3" @pick="pick" />
        <div ref="scroller" class="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-2 pb-8">
          <SettingsForm v-model:tab="tab" :section="section" :files="files" />
        </div>
      </div>
    </SheetContent>
  </Sheet>
</template>
