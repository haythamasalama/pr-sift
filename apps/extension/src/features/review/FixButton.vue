<script setup lang="ts">
import { ExternalLink, KeyRound, RefreshCw } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { openOptions } from '../../lib/extension'
import { TOKENS_URL } from '../../lib/links'
import type { PrRef } from '../../lib/types'
import type { Fix } from './problem'

// The one step that helps, in the place of the button that did not work.
const { fix, pr } = defineProps<{ fix: Fix; pr: PrRef }>()
const emit = defineEmits<{ used: [] }>()

const reload = () => location.reload()
function updateToken() {
  openOptions('token')
  emit('used')
}
</script>

<template>
  <Button v-if="fix === 'token'" size="sm" @click="updateToken"><KeyRound /> Update token</Button>
  <Button v-else-if="fix === 'reload'" size="sm" @click="reload"><RefreshCw /> Reload the page</Button>
  <Button v-else as-child size="sm">
    <a
      :href="fix === 'sso' ? TOKENS_URL : `https://github.com/${pr.owner}/${pr.repo}/pull/${pr.number}`"
      target="_blank"
      rel="noopener noreferrer"
      @click="emit('used')"
      >{{ fix === 'sso' ? 'Open my tokens' : 'Check on GitHub' }} <ExternalLink
    /></a>
  </Button>
</template>
