<script setup lang="ts">
import { ChevronDown } from '@lucide/vue'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'

/** A row that keeps what is needed once out of the way: its name, and the rest under it once pressed. */
const { label } = defineProps<{ label: string }>()
const open = defineModel<boolean>('open', { default: false })
</script>

<template>
  <Collapsible v-model:open="open" class="flex flex-col py-1.5">
    <CollapsibleTrigger
      class="group flex h-8 w-full items-center justify-between rounded-md text-left text-[13px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      <span data-slot="field-title">{{ label }}</span>
      <ChevronDown
        class="mr-2 size-4 text-muted-foreground transition-transform duration-200 group-hover:text-foreground group-data-[state=open]:rotate-180"
      />
    </CollapsibleTrigger>
    <CollapsibleContent class="flex flex-col gap-2 pt-1.5 pb-2"><slot /></CollapsibleContent>
  </Collapsible>
</template>
