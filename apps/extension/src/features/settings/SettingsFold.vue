<script setup lang="ts">
import { ChevronDown } from '@lucide/vue'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'

/** A card that keeps what is needed once out of the way: its name, and the rest under it once pressed. */
const { label } = defineProps<{ label: string }>()
const open = defineModel<boolean>('open', { default: false })
</script>

<template>
  <Collapsible v-model:open="open" class="set-card set-fold">
    <CollapsibleTrigger class="set-fold-top">
      <span>{{ label }}</span>
      <ChevronDown class="set-turn" />
    </CollapsibleTrigger>
    <CollapsibleContent><slot /></CollapsibleContent>
  </Collapsible>
</template>
