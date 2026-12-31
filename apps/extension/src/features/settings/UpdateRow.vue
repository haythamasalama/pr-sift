<script setup lang="ts">
import { computed } from 'vue'
import { ExternalLink, RefreshCw, RotateCw } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import BrandLogo from '../../components/BrandLogo.vue'
import { useUpdates } from '../updates/useUpdates'
import RowNote from './RowNote.vue'

/** On the page the version is beside the name. In the window it is beside What's new. */
const { page = false } = defineProps<{ page?: boolean }>()
const { version, ready, checking, result, status, throttled, check, restart, openExtensionsPage } = useUpdates()
const note = computed(() => (ready.value || checking.value ? '' : status.value))
</script>

<template>
  <div class="set-row set-brand">
    <BrandLogo />
    <div class="set-lab">
      <span class="set-name"
        >PR Sift <span v-if="page && version" class="set-n">{{ version }}</span></span
      >
      <RowNote v-if="note && (result === 'no_update' || result === 'error')" :failed="result === 'error'">{{ note }}</RowNote>
      <p v-else-if="note" role="status">{{ note }}</p>
    </div>
    <Button
      v-if="ready"
      class="set-b set-ink"
      :title="`PR Sift ${ready} is here. Reload your open GitHub tabs afterwards.`"
      @click="restart"
    >
      <RotateCw /> Restart to update
    </Button>
    <Button
      v-else-if="throttled"
      variant="outline"
      class="set-b"
      title="Turn on Developer mode there, then press Update"
      @click="openExtensionsPage"
    >
      <ExternalLink /> Update in Chrome
    </Button>
    <Button v-else variant="outline" class="set-b" :disabled="checking" @click="check">
      <RefreshCw v-if="checking" class="set-spin" /> Check for updates
    </Button>
  </div>
</template>
