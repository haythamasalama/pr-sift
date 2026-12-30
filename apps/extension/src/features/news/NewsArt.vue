<script setup lang="ts">
defineProps<{ id: string }>()
</script>

<template>
  <div v-if="id === 'ai'" class="flex flex-col gap-2 rounded-md bg-muted p-3 text-xs" aria-hidden="true">
    <span class="max-w-[85%] self-end rounded-lg bg-primary px-2.5 py-1.5 text-primary-foreground">Which file should I read first?</span>
    <span class="max-w-[85%] self-start rounded-lg bg-background px-2.5 py-1.5">Start with checkout.ts. The rest follows from it.</span>
  </div>
  <div v-else-if="id === 'pulls'" class="flex flex-col gap-1.5 rounded-md bg-muted p-3" aria-hidden="true">
    <span v-for="width in ['w-40', 'w-52', 'w-32']" :key="width" class="flex h-6 items-center gap-2 rounded-sm bg-background px-2">
      <span class="size-2 rounded-full bg-foreground" /><span class="h-1.5 rounded-full bg-foreground/25" :class="width" />
    </span>
  </div>
</template>
