<script setup lang="ts">
import { onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { TRACK, TRACK_ITEM } from '@/components/controls'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { LINK_COUNT, LINK_KEY } from '../../lib/assistantLink'
import { onStorageKey, storageGet, storageRemove } from '../../lib/extension'
import { getSettings } from '../../lib/settings'
import { MCP_CLIENTS, type McpClient } from '../assistant/mcpClients'
import CopyLine from './CopyLine.vue'
import SettingsFold from './SettingsFold.vue'
import SettingsRow from './SettingsRow.vue'
import SettingsSection from './SettingsSection.vue'

const { page = false } = defineProps<{ page?: boolean }>()
const enabled = defineModel<boolean>({ required: true })

const client = shallowRef<McpClient>(MCP_CLIENTS[0]!)
const links = shallowRef(0)
/** An assistant connected here before, so the setup is done even while none is running. */
const known = shallowRef(false)
const setupOpen = shallowRef(false)
const stops: (() => void)[] = []

onMounted(async () => {
  stops.push(
    onStorageKey<number>(LINK_COUNT, (n) => (links.value = n ?? 0)),
    onStorageKey<string>(LINK_KEY, (key) => (known.value = Boolean(key))),
  )
  links.value = (await storageGet<number>(LINK_COUNT)) ?? 0
  known.value = Boolean(await storageGet<string>(LINK_KEY))
  setupOpen.value = !known.value && !links.value
  // Whoever notes are already copied for is the likely one here too.
  const { assistant } = await getSettings()
  choose(assistant)
})
onBeforeUnmount(() => stops.forEach((stop) => stop()))
// The steps are over once it connects, so they fold away. Turned off and on, it starts from them again.
watch([known, () => links.value > 0], ([before, linked]) => (setupOpen.value = !before && !linked))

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
  <SettingsSection id="ai" :page="page" title="MCP" description="Claude, Codex, Cursor and others can read the pull request you have open.">
    <SettingsRow
      control-id="settings-assistant-access"
      label="Connect your AI"
      description="It reads the code you ask about, and can never comment, approve or merge."
    >
      <template v-if="enabled" #mark>
        <Badge
          variant="outline"
          class="-my-0.5"
          data-link-status
          :title="links ? undefined : 'Open a pull request in PR Sift and start your AI. It connects within a few seconds.'"
        >
          <span class="size-1.5 rounded-full" :class="links ? 'bg-success' : 'bg-muted-foreground/50'" aria-hidden="true" />
          {{ links ? 'Connected' : 'Not connected' }}
        </Badge>
      </template>
      <Switch id="settings-assistant-access" :model-value="enabled" @update:model-value="toggle" />
    </SettingsRow>
    <SettingsFold v-if="enabled" v-model:open="setupOpen" :label="known || links ? 'Add another AI' : 'Add it to your AI'">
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
      <CopyLine mono :text="client.setup" label="Copy the setup" data-mcp-setup />
      <p class="text-xs text-muted-foreground">{{ client.hint }} Then open a pull request here and start your AI.</p>
    </SettingsFold>
    <SettingsFold label="What you can ask">
      <CopyLine v-for="question in QUESTIONS" :key="question" :text="question" label="Copy the question" data-mcp-question />
    </SettingsFold>
  </SettingsSection>
</template>
