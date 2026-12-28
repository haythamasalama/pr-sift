<script setup lang="ts">
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

const { owner } = defineProps<{ owner: string }>()
</script>

<template>
  <Avatar class="size-4 rounded-sm after:hidden">
    <AvatarImage :src="`https://github.com/${encodeURIComponent(owner)}.png?size=64`" alt="" class="rounded-sm" />
    <AvatarFallback class="rounded-sm text-[10px] uppercase">{{ owner.slice(0, 1) }}</AvatarFallback>
  </Avatar>
</template>
