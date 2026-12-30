<script setup lang="ts">
import { onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { TRACK, TRACK_ITEM } from '@/components/controls'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { LINK_COUNT, LINK_KEY } from '../../lib/assistantLink'
import { onStorageKey, storageGet, storageRemove } from '../../lib/extension'
import { getSettings } from '../../lib/settings'
import { MCP_CLIENTS, type McpClient } from '../assistant/mcpClients'
import McpMark from '../../components/McpMark.vue'
import CopyLine from './CopyLine.vue'
import SettingsRow from './SettingsRow.vue'
import SettingsSection from './SettingsSection.vue'

const { framed = false } = defineProps<{ framed?: boolean }>()
const enabled = defineModel<boolean>({ required: true })

const client = shallowRef<McpClient>(MCP_CLIENTS[0]!)
const links = shallowRef(0)
let stop = () => {}

onMounted(async () => {
  stop = onStorageKey<number>(LINK_COUNT, (n) => (links.value = n ?? 0))
  links.value = (await storageGet<number>(LINK_COUNT)) ?? 0
  // Whoever notes are already copied for is the likely one here too.
  const { assistant } = await getSettings()
  choose(assistant)
})
onBeforeUnmount(() => stop())

function toggle(on: boolean) {
  // Off also forgets the server it trusted, so turning it on again pairs from the start.
  if (!on) void storageRemove(LINK_KEY)
  enabled.value = on
}

function choose(id: string) {
  client.value = MCP_CLIENTS.find((c) => c.id === id) ?? client.value
}

const QUESTIONS = [
  'What changed here, and which files changed most?',
  'Which file should I read first?',
  'Mark every file where only an import path changed as viewed.',
]
</script>

<template>
  <SettingsSection
    id="ai"
    :framed="framed"
    :headless="!framed"
    title="PR Sift MCP"
    description="Claude, Codex, Cursor and others can read the pull request you have open."
  >
    <template #icon><McpMark class="size-6" /></template>
    <SettingsRow control-id="settings-assistant-access" label="Connect your AI">
      <template #description>
        The code you ask about goes to that assistant. It can tick files, add private notes and open the merge window, and can never
        comment, approve or merge.
      </template>
      <Switch id="settings-assistant-access" :model-value="enabled" @update:model-value="toggle" />
    </SettingsRow>
    <template v-if="enabled">
      <SettingsRow label="1. Add it to your AI" :description="client.hint" stacked>
        <ToggleGroup
          type="single"
          size="sm"
          :spacing="0.5"
          :class="[TRACK, 'w-fit flex-wrap']"
          aria-label="Your assistant"
          :model-value="client.id"
          @update:model-value="(v) => v && choose(String(v))"
        >
          <ToggleGroupItem v-for="c in MCP_CLIENTS" :key="c.id" :value="c.id" :class="[TRACK_ITEM, 'gap-1.5 text-[13px]']">
            <svg v-if="c.logo" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" class="size-3.5" aria-hidden="true">
              <path :d="c.logo" />
            </svg>
            {{ c.label }}
          </ToggleGroupItem>
        </ToggleGroup>
        <CopyLine mono class="mt-1" :text="client.setup" label="Copy the setup" data-mcp-setup />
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
    <SettingsRow :label="enabled ? '2. Ask it about the pull request' : 'What you can ask'" stacked>
      <div class="flex flex-col gap-1.5">
        <CopyLine v-for="question in QUESTIONS" :key="question" :text="question" label="Copy the question" data-mcp-question />
      </div>
    </SettingsRow>
  </SettingsSection>
</template>
