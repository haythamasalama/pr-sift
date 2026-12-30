<script setup lang="ts">
import { PanelLeft } from '@lucide/vue'
import { Button } from '@/components/ui/button'

const { shown, what = 'sidebar' } = defineProps<{ shown: boolean; what?: string }>()
</script>

<template>
  <Button
    variant="ghost"
    size="icon"
    class="size-[30px] text-muted-foreground"
    :aria-label="`${shown ? 'Hide' : 'Show'} ${what}`"
    :title="`${shown ? 'Hide' : 'Show'} ${what}`"
    ><PanelLeft
  /></Button>
</template>
