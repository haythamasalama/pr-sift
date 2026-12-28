<script setup lang="ts">
import { onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { Check, Copy, Sparkles } from '@lucide/vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { LINK_COUNT, LINK_KEY } from '../../lib/assistantLink'
import { onStorageKey, storageGet, storageRemove } from '../../lib/extension'
import { getSettings } from '../../lib/settings'
import { MCP_CLIENTS, type McpClient } from '../assistant/mcpClients'
import SettingsRow from './SettingsRow.vue'
import SettingsSection from './SettingsSection.vue'

const { framed = false } = defineProps<{ framed?: boolean }>()
const enabled = defineModel<boolean>({ required: true })

const client = shallowRef<McpClient>(MCP_CLIENTS[0]!)
const links = shallowRef(0)
const copied = shallowRef(false)
let stop = () => {}
let timer: ReturnType<typeof setTimeout> | undefined

onMounted(async () => {
  stop = onStorageKey<number>(LINK_COUNT, (n) => (links.value = n ?? 0))
  links.value = (await storageGet<number>(LINK_COUNT)) ?? 0
  // Whoever notes are already copied for is the likely one here too.
  const { assistant } = await getSettings()
  choose(assistant)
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

function choose(id: string) {
  client.value = MCP_CLIENTS.find((c) => c.id === id) ?? client.value
  copied.value = false
}

async function copy() {
  await navigator.clipboard.writeText(client.value.setup)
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
        The code you ask about goes to that assistant. It can tick files, add private notes and open the merge window, and can never
        comment, approve or merge.
      </template>
      <Switch id="settings-assistant-access" :model-value="enabled" @update:model-value="toggle" />
    </SettingsRow>
    <template v-if="enabled">
      <SettingsRow label="Your assistant" :description="client.hint" stacked>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          :spacing="1"
          class="flex-wrap"
          aria-label="Your assistant"
          :model-value="client.id"
          @update:model-value="(v) => v && choose(String(v))"
        >
          <ToggleGroupItem v-for="c in MCP_CLIENTS" :key="c.id" :value="c.id" class="gap-1.5">
            <svg v-if="c.logo" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" class="size-3.5" aria-hidden="true">
              <path :d="c.logo" />
            </svg>
            {{ c.label }}
          </ToggleGroupItem>
        </ToggleGroup>
        <div class="mt-2 flex min-w-0 items-start gap-2 rounded-md border bg-muted/40 py-1 pr-1 pl-2.5">
          <pre class="min-w-0 flex-1 py-1.5 font-mono text-xs leading-4 break-all whitespace-pre-wrap" data-mcp-setup>{{
            client.setup
          }}</pre>
          <Button variant="ghost" size="icon-sm" :aria-label="copied ? 'Copied' : 'Copy the setup'" @click="copy">
            <Check v-if="copied" class="text-success-fg" /><Copy v-else />
          </Button>
        </div>
      </SettingsRow>
      <SettingsRow
        label="Status"
        :description="links ? undefined : 'Open a pull request in PR Sift and start your assistant. It connects within a few seconds.'"
      >
        <Badge variant="outline" data-link-status>
          <span class="size-1.5 rounded-full" :class="links ? 'bg-success' : 'bg-muted-foreground/50'" aria-hidden="true" />
          {{ links ? 'Connected' : 'Not connected' }}
        </Badge>
      </SettingsRow>
    </template>
  </SettingsSection>
</template>
