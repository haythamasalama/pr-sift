<script setup lang="ts">
import BrandMark from '../../components/BrandMark.vue'
import OwnerIcon from '../pulls/OwnerIcon.vue'

/** The owner's picture, or PR Sift's own mark on the list of all repositories. */
defineProps<{ owner?: string }>()
</script>

<template>
  <OwnerIcon v-if="owner" :owner="owner" class="shrink-0" />
  <span v-else class="flex shrink-0 items-center justify-center bg-primary text-primary-foreground">
    <BrandMark class="size-[58%]" />
  </span>
</template>
