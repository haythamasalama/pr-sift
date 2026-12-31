<script setup lang="ts">
import { onBeforeUnmount, shallowRef, watch } from 'vue'
import { Check, Copy, Plus } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { LINK_KEY } from '../../lib/assistantLink'
import { storageRemove } from '../../lib/extension'
import { MCP_CLIENTS, type McpClient } from '../assistant/mcpClients'
import { useAssistantStatus } from '../assistant/useAssistantStatus'
import SettingsFold from './SettingsFold.vue'
import SettingsSection from './SettingsSection.vue'

const { page = false } = defineProps<{ page?: boolean }>()
const enabled = defineModel<boolean>({ required: true })

const client = shallowRef<McpClient>(MCP_CLIENTS[0]!)
const { links, known, loaded } = useAssistantStatus()
const setupOpen = shallowRef(false)
// The steps are over once it connects, so they fold away. Turned off and on, it starts from them again.
watch([loaded, known, () => links.value > 0], ([ready, before, linked]) => (setupOpen.value = ready && !before && !linked))
onBeforeUnmount(() => clearTimeout(timer))

function toggle(on: boolean) {
  // Off also forgets the server it trusted, so turning it on again pairs from the start.
  if (!on) void storageRemove(LINK_KEY)
  enabled.value = on
}

function choose(id: string) {
  client.value = MCP_CLIENTS.find((c) => c.id === id) ?? client.value
}

/** What was copied last, for as long as its tick shows. */
const copied = shallowRef('')
let timer: ReturnType<typeof setTimeout> | undefined
async function copy(text: string) {
  await navigator.clipboard.writeText(text)
  copied.value = text
  clearTimeout(timer)
  timer = setTimeout(() => (copied.value = ''), 1600)
}

const QUESTIONS = [
  'What changed here, and which files changed most?',
  'Which file should I read first?',
  'Mark every file where only an import path changed as viewed.',
]
</script>

<template>
  <SettingsSection id="ai" :page="page" title="MCP">
    <div class="set-card">
      <div class="set-row">
        <div class="set-lab">
          <span class="set-name">
            <label for="settings-assistant-access">Connect your AI</label>
            <span
              v-if="enabled"
              class="set-n"
              data-link-status
              :title="links ? undefined : 'Open a pull request in PR Sift and start your AI. It connects within a few seconds.'"
              ><i class="set-dot" :data-on="links > 0" aria-hidden="true" />{{ links ? 'Connected' : 'Not connected' }}</span
            >
          </span>
          <p>It can read and mark files, never comment, approve or merge.</p>
        </div>
        <Switch id="settings-assistant-access" :model-value="enabled" @update:model-value="toggle" />
      </div>
    </div>
    <template v-if="enabled">
      <SettingsFold v-model:open="setupOpen" :label="known || links ? 'Add another AI' : 'Add it to your AI'">
        <div class="set-fold-in">
          <ToggleGroup
            type="single"
            :spacing="1"
            class="set-assistants"
            aria-label="Your assistant"
            :model-value="client.id"
            @update:model-value="(v) => v && choose(String(v))"
          >
            <ToggleGroupItem v-for="c in MCP_CLIENTS" :key="c.id" :value="c.id">
              <svg v-if="c.logo" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path :d="c.logo" /></svg>
              <Plus v-else />
              {{ c.label }}
            </ToggleGroupItem>
          </ToggleGroup>
          <p class="set-quiet">{{ client.hint }}</p>
          <div class="set-command" data-mcp-setup>
            <pre>{{ client.setup }}</pre>
            <Button
              variant="ghost"
              class="set-b set-icon set-ghost"
              :aria-label="copied === client.setup ? 'Copied' : 'Copy the setup'"
              @click="copy(client.setup)"
            >
              <Check v-if="copied === client.setup" /><Copy v-else />
            </Button>
          </div>
        </div>
      </SettingsFold>
      <SettingsFold label="What you can ask">
        <div class="set-fold-in set-asks">
          <button v-for="question in QUESTIONS" :key="question" type="button" data-mcp-question @click="copy(question)">
            <span>{{ question }}</span><Check v-if="copied === question" aria-label="Copied" /><Copy v-else aria-label="Copy" />
          </button>
        </div>
      </SettingsFold>
    </template>
  </SettingsSection>
</template>
