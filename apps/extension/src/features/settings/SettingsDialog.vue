<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue'
import { RotateCcw, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import type { PrFile } from '../../lib/types'
import SettingsForm from './SettingsForm.vue'
import SettingsLinks from './SettingsLinks.vue'
import SettingsNav from './SettingsNav.vue'
import { SETTINGS_TABS, TAB_OF, type SettingsSectionId, type SettingsTab } from './sections'

const open = defineModel<boolean>('open', { default: false })
const { section, files } = defineProps<{ section?: SettingsSectionId; files?: PrFile[] }>()

const tab = shallowRef<SettingsTab>('general')
const title = computed(() => SETTINGS_TABS.find((t) => t.id === tab.value)!.label)
const scroller = useTemplateRef<HTMLElement>('scroller')
const form = useTemplateRef<InstanceType<typeof SettingsForm>>('form')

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

// Menus and dialogs that open this one hand focus back to their trigger outside it as they close.
const stayOpen = (event: Event) => event.preventDefault()
</script>

<template>
  <Dialog v-model:open="open">
    <!-- Built like the rest of PR Sift: what to pick from on the bar's tone, and the page beside it. -->
    <DialogContent
      :show-close-button="false"
      class="flex h-[min(540px,calc(100%-3rem))] flex-col gap-0 overflow-hidden bg-background p-0 shadow-overlay sm:max-w-[720px] sm:flex-row"
      @open-auto-focus="keepFocusForSection"
      @focus-outside="stayOpen"
    >
      <DialogDescription class="sr-only">Changes apply right away.</DialogDescription>
      <div class="ps-bar flex shrink-0 flex-col bg-toolbar px-3 pb-2 max-sm:border-b sm:w-[180px] sm:border-r">
        <DialogTitle class="flex h-[52px] shrink-0 items-center px-2.5 text-[15px] leading-5 font-semibold">Settings</DialogTitle>
        <SettingsNav :current="tab" @pick="pick" />
        <SettingsLinks class="mt-auto flex-col max-sm:hidden" />
      </div>
      <div class="flex min-h-0 min-w-0 flex-1 flex-col">
        <div class="flex h-[52px] shrink-0 items-center pr-3 pl-6 max-sm:absolute max-sm:top-0 max-sm:right-0">
          <p class="flex-1 text-[15px] leading-5 font-medium max-sm:sr-only" aria-hidden="true">{{ title }}</p>
          <Button
            v-if="tab === 'appearance' && form && !form.appearanceIsDefault"
            variant="ghost"
            size="icon"
            class="size-[30px] text-muted-foreground"
            aria-label="Reset appearance"
            title="Reset appearance"
            @click="form.resetAppearance"
            ><RotateCcw
          /></Button>
          <DialogClose as-child>
            <Button variant="ghost" size="icon" class="size-[30px] text-muted-foreground" aria-label="Close" title="Close · Esc"
              ><X
            /></Button>
          </DialogClose>
        </div>
        <div ref="scroller" class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6">
          <SettingsForm ref="form" v-model:tab="tab" :section="section" :files="files" />
          <SettingsLinks class="-ml-2.5 pt-3 sm:hidden" />
        </div>
      </div>
    </DialogContent>
  </Dialog>
</template>
