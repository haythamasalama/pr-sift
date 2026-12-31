<script setup lang="ts">
import { X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'

/** A window over the review, the size and shape of Settings. It keeps its height, so what it holds can change without a jump. */
const { title, description } = defineProps<{ title: string; description?: string }>()
const emit = defineEmits<{ close: [] }>()
</script>

<template>
  <Dialog :open="true" @update:open="(open) => !open && emit('close')">
    <DialogContent
      :show-close-button="false"
      class="flex h-[min(540px,calc(100%-3rem))] flex-col gap-0 overflow-hidden bg-background p-0 shadow-overlay sm:max-w-[720px]"
    >
      <DialogDescription class="sr-only">{{ description ?? title }}</DialogDescription>
      <div class="flex min-h-[52px] shrink-0 flex-wrap items-center gap-x-4 gap-y-2 py-2.5 pr-3 pl-5">
        <DialogTitle class="truncate text-[15px] leading-5 font-semibold">{{ title }}</DialogTitle>
        <slot name="head" />
        <DialogClose as-child>
          <Button variant="ghost" size="icon" class="ml-auto size-[30px] text-muted-foreground" aria-label="Close" title="Close · Esc">
            <X />
          </Button>
        </DialogClose>
      </div>
      <div class="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-5 pt-1 pb-5">
        <slot />
      </div>
      <div v-if="$slots.footer" class="shrink-0 border-t px-5 py-3">
        <slot name="footer" />
      </div>
    </DialogContent>
  </Dialog>
</template>
