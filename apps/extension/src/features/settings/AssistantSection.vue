<script setup lang="ts">
import { onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { Check, Copy, Sparkles } from '@lucide/vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { LINK_COUNT, LINK_KEY } from '../../lib/assistantLink'
import { onStorageKey, storageGet, storageRemove } from '../../lib/extension'
import SettingsRow from './SettingsRow.vue'
import SettingsSection from './SettingsSection.vue'

const { framed = false } = defineProps<{ framed?: boolean }>()
const enabled = defineModel<boolean>({ required: true })

const COMMAND =
  'claude mcp add pr-sift --scope user -- npx -y https://github.com/haythamasalama/pr-sift/releases/latest/download/pr-sift-mcp.tgz'

const links = shallowRef(0)
const copied = shallowRef(false)
let stop = () => {}
let timer: ReturnType<typeof setTimeout> | undefined

onMounted(async () => {
  stop = onStorageKey<number>(LINK_COUNT, (n) => (links.value = n ?? 0))
  links.value = (await storageGet<number>(LINK_COUNT)) ?? 0
})
onBeforeUnmount(() => {
  stop()
  clearTimeout(timer)
})

function toggle(on: boolean) {
  // Off also forgets the server it trusted, so turning it on again pairs from the start.
  if (!on) void storageRemove(LINK_KEY)
  enabled.value = on
}

async function copy() {
  await navigator.clipboard.writeText(COMMAND)
  copied.value = true
  clearTimeout(timer)
  timer = setTimeout(() => (copied.value = false), 2000)
}
</script>

<template>
  <SettingsSection
    id="ai"
    :framed="framed"
    :headless="!framed"
    title="AI"
    description="Ask an assistant about the pull request you are reviewing."
  >
    <template #icon><Sparkles class="size-6" /></template>
    <SettingsRow control-id="settings-assistant-access" label="Connect an assistant">
      <template #description>
        The code you ask about goes to that assistant. It can tick files and add private notes, and can never comment, approve or merge.
      </template>
      <Switch id="settings-assistant-access" :model-value="enabled" @update:model-value="toggle" />
    </SettingsRow>
    <template v-if="enabled">
      <SettingsRow label="Claude Code" description="Run this once in a terminal." stacked>
        <div class="flex min-w-0 items-center gap-2 rounded-md border bg-muted/40 py-1 pr-1 pl-2.5">
          <code class="min-w-0 flex-1 truncate font-mono text-xs" :title="COMMAND">{{ COMMAND }}</code>
          <Button variant="ghost" size="icon-sm" :aria-label="copied ? 'Copied' : 'Copy the command'" @click="copy">
            <Check v-if="copied" class="text-success-fg" /><Copy v-else />
          </Button>
        </div>
      </SettingsRow>
      <SettingsRow
        label="Status"
        :description="links ? undefined : 'Open a pull request in PR Sift and start Claude Code. It connects within a few seconds.'"
      >
        <Badge variant="outline" data-link-status>
          <span class="size-1.5 rounded-full" :class="links ? 'bg-success' : 'bg-muted-foreground/50'" aria-hidden="true" />
          {{ links ? 'Connected' : 'Not connected' }}
        </Badge>
      </SettingsRow>
    </template>
  </SettingsSection>
</template>
