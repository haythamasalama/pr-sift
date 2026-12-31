<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import { Button } from '@/components/ui/button'
import McpMark from '../../components/McpMark.vue'
import { getSettings, onSettingsChange } from '../../lib/settings'
import { useSettingsOpener } from '../settings/useSettingsOpener'
import { useAssistantStatus } from './useAssistantStatus'

const { reviewing = false } = defineProps<{
  /** A review is on screen. Assistants connect to reviews, so only there is a missing one worth a red dot. */
  reviewing?: boolean
}>()

const openSettings = useSettingsOpener()
const { links } = useAssistantStatus()

const enabled = shallowRef(false)
let stop = () => {}
onMounted(async () => {
  stop = onSettingsChange((s) => (enabled.value = s.assistantAccess))
  enabled.value = (await getSettings()).assistantAccess
})

// A review that just opened connects within a moment. Red waits for that, or it would flash on every one.
const GRACE = 2500
const missing = computed(() => enabled.value && reviewing && !links.value)
const late = shallowRef(false)
let timer: ReturnType<typeof setTimeout> | undefined
watch(missing, (is) => {
  clearTimeout(timer)
  late.value = false
  if (is) timer = setTimeout(() => (late.value = true), GRACE)
})
onBeforeUnmount(() => {
  stop()
  clearTimeout(timer)
})

const state = computed(() => {
  if (!enabled.value) return { title: 'Connect your AI (MCP)' }
  if (links.value) return { dot: 'bg-success-fg', title: 'MCP · Connected' }
  if (late.value) return { dot: 'bg-destructive', title: 'MCP · Not connected' }
  return { title: reviewing ? 'MCP' : 'MCP · Connects once a pull request is open' }
})
</script>

<template>
  <Button
    variant="ghost"
    size="icon"
    class="relative size-8 text-muted-foreground"
    :aria-label="state.title"
    :title="state.title"
    @click="openSettings('ai')"
  >
    <!--
      The dot sits in a notch of the mark, not on top of it, so it needs no ring in the colour of what is behind. The class
      gives the mark the ink that a theme gives the icons beside it.
    -->
    <McpMark
      class="lucide"
      :class="state.dot && '[mask:radial-gradient(circle_at_calc(100%-1.5px)_calc(100%-1.5px),transparent_4.75px,black_5.25px)]'"
    />
    <span
      class="absolute right-[5px] bottom-[5px] size-[7px] rounded-full transition-[scale,background-color] duration-200"
      :class="state.dot ?? 'scale-0'"
    />
  </Button>
</template>
