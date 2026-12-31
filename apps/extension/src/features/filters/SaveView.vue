<script setup lang="ts">
import { shallowRef } from 'vue'
import { Bookmark } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { TOOL } from '@/components/controls'

/** Names the chosen types and folders, so they come back in one click. */
const { patterns } = defineProps<{ patterns: string[] }>()
const emit = defineEmits<{ save: [name: string] }>()

const open = shallowRef(false)
const name = shallowRef('')

function save() {
  const wanted = name.value.trim()
  if (!wanted) return
  emit('save', wanted)
  name.value = ''
  open.value = false
}
</script>

<template>
  <Popover v-model:open="open">
    <PopoverTrigger as-child>
      <Button variant="ghost" size="xs" :class="[TOOL, 'px-[7px]']" title="Save view: keep these types and folders as a filter">
        <Bookmark /><span class="sr-only">Save view</span>
      </Button>
    </PopoverTrigger>
    <PopoverContent align="start" class="w-72 gap-2.5 p-3">
      <form class="flex flex-col gap-2.5" @submit.prevent="save">
        <p class="text-sm font-medium">Save as a filter</p>
        <Input v-model="name" aria-label="Filter name" placeholder="Name, such as Backend" class="h-8 text-xs md:text-xs" />
        <p class="truncate font-mono text-[11px] text-muted-foreground" :title="patterns.join('  ')">{{ patterns.join('  ') }}</p>
        <div class="flex justify-end gap-2">
          <Button type="button" variant="outline" size="sm" @click="open = false">Cancel</Button>
          <Button type="submit" size="sm" :disabled="!name.trim()">Save</Button>
        </div>
      </form>
    </PopoverContent>
  </Popover>
</template>
