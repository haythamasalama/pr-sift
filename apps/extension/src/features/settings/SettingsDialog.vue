<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue'
import { RotateCcw, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { openPage } from '../../lib/extension'
import type { PrFile } from '../../lib/types'
import { currentVersion } from '../../lib/updates'
import SettingsForm from './SettingsForm.vue'
import SettingsNav from './SettingsNav.vue'
import { SETTINGS_TABS, TAB_OF, type SettingsSectionId, type SettingsTab } from './sections'

const open = defineModel<boolean>('open', { default: false })
const { section, files } = defineProps<{ section?: SettingsSectionId; files?: PrFile[] }>()

const version = currentVersion()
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
    <DialogContent
      :show-close-button="false"
      class="set-frame flex h-[min(540px,calc(100%-3rem))] gap-0 overflow-hidden bg-background p-0 shadow-overlay max-sm:h-[min(640px,calc(100%-3rem))] sm:max-w-[720px]"
      @open-auto-focus="keepFocusForSection"
      @focus-outside="stayOpen"
    >
      <!-- Built like the rest of PR Sift: what to pick from on the bar's tone, and the part beside it. -->
      <div class="set set-window">
        <aside class="ps-bar">
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription class="sr-only">Changes apply right away.</DialogDescription>
          <SettingsNav :current="tab" @pick="pick" />
          <button type="button" class="set-foot" @click="openPage('whats-new')">
            What’s new<span v-if="version" class="set-n">{{ version }}</span>
          </button>
        </aside>
        <section>
          <header>
            <p class="set-title" aria-hidden="true">{{ title }}</p>
            <Button
              v-if="tab === 'appearance' && form && !form.appearanceIsDefault"
              variant="ghost"
              class="set-b set-icon set-ghost"
              aria-label="Reset appearance"
              title="Reset appearance"
              @click="form.resetAppearance"
              ><RotateCcw
            /></Button>
            <DialogClose as-child>
              <Button variant="ghost" class="set-b set-icon set-ghost" aria-label="Close" title="Close · Esc"><X /></Button>
            </DialogClose>
          </header>
          <div ref="scroller" class="set-scroll">
            <SettingsForm ref="form" v-model:tab="tab" :section="section" :files="files" />
          </div>
        </section>
      </div>
    </DialogContent>
  </Dialog>
</template>
