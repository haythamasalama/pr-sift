<script setup lang="ts">
import { Check, CircleAlert } from '@lucide/vue'

/** What a press did, under the name of its row. */
const { failed = false } = defineProps<{ failed?: boolean }>()
</script>

<template>
  <p role="status"><CircleAlert v-if="failed" class="set-failed" /><Check v-else class="set-ok" /><slot /></p>
</template>
