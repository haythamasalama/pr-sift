<script setup lang="ts">
import { onMounted, shallowRef } from 'vue'
import { Sparkles, X } from '@lucide/vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import NoticeBar from '../../components/NoticeBar.vue'
import { storageGet, storageSet } from '../../lib/extension'
import { useSettingsOpener } from '../settings/useSettingsOpener'

const { connected, autoOpen } = defineProps<{ connected: boolean; autoOpen: boolean }>()

const SHOWN_KEY = 'mcpTipShown'
const open = shallowRef(false)
const openSettings = useSettingsOpener()

onMounted(async () => {
  if (connected || (await storageGet<boolean>(SHOWN_KEY))) return
  // One tip at a time: the one about opening on its own comes first.
  if (!autoOpen && !(await storageGet<boolean>('autoOpenTipDismissed'))) return
  open.value = true
  // Shown is enough. It never comes back on the next pull request, even when nobody closed it.
  await storageSet({ [SHOWN_KEY]: true })
})

function setUp() {
  open.value = false
  openSettings('ai')
}
</script>

<template>
  <NoticeBar v-if="open && !connected">
    <template #icon><Sparkles /></template>
    <span class="font-medium text-foreground">Try the PR Sift MCP</span>
    <Badge variant="outline" class="mx-1.5 h-4 px-1.5 text-[10px]">Beta</Badge>
    Ask Claude, Codex or another assistant about this pull request, or have it mark files viewed.
    <template #actions>
      <Button variant="outline" size="sm" @click="setUp">Set up</Button>
      <Button variant="ghost" size="icon-sm" aria-label="Dismiss" title="Dismiss" @click="open = false"><X /></Button>
    </template>
  </NoticeBar>
</template>
