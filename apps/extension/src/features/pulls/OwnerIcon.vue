<script setup lang="ts">
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

/** Often a logo, so the corners are only softened, as on GitHub: a rounder shape cuts into it. */
const { owner } = defineProps<{ owner: string }>()
</script>

<template>
  <Avatar class="size-4 overflow-hidden rounded-[min(var(--radius),18%)] after:hidden">
    <AvatarImage :src="`https://github.com/${encodeURIComponent(owner)}.png?size=80`" alt="" class="rounded-none" />
    <AvatarFallback class="rounded-none text-[10px] uppercase">{{ owner.slice(0, 1) }}</AvatarFallback>
  </Avatar>
</template>
