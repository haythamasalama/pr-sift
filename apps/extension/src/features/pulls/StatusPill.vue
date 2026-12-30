<script setup lang="ts">
import type { PullTone } from '@pr-sift/core'
import { Badge } from '@/components/ui/badge'
import { TONE_PILL } from './tones'

defineProps<{ tone: PullTone }>()
</script>

<template>
  <Badge variant="secondary" class="rounded-full font-medium" :class="TONE_PILL[tone]"><slot /></Badge>
</template>
