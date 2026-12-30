<script setup lang="ts">
const { title, tone } = defineProps<{
  title?: string
  /** The text colour of the icon and the title, when the notice has one. */
  tone?: string
}>()
</script>

<template>
  <div
    role="status"
    class="flex items-center gap-3 border-b py-2 pr-[calc(0.75rem+var(--notice-end,0px))] pl-[calc(0.75rem+var(--notice-start,0px))] text-xs"
  >
    <span class="flex size-4 shrink-0 items-center justify-center [&_svg]:size-4" :class="tone ?? 'text-muted-foreground'"
      ><slot name="icon"
    /></span>
    <p class="min-w-0 flex-1 leading-5">
      <span v-if="title" class="font-medium" :class="tone ?? 'text-foreground'">{{ title }}</span>
      {{ ' ' }}<span class="text-muted-foreground"><slot /></span>
    </p>
    <div class="flex shrink-0 items-center gap-1.5"><slot name="actions" /></div>
  </div>
</template>
