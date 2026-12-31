<script setup lang="ts">
import { ExternalLink, RefreshCw, RotateCw } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { useUpdates } from '../updates/useUpdates'
import SettingsRow from './SettingsRow.vue'
import { sectionElementId } from './sections'

const { version, ready, checking, status, throttled, check, restart, openExtensionsPage } = useUpdates()
</script>

<template>
  <SettingsRow :id="sectionElementId('updates')" data-section="updates" :label="`PR Sift ${version}`">
    <template v-if="status && !checking" #description>
      <span role="status">{{ ready ? 'Reload open GitHub tabs afterwards.' : status }}</span>
    </template>
    <Button v-if="ready" size="sm" @click="restart"><RotateCw /> Restart to update to {{ ready }}</Button>
    <Button
      v-else-if="throttled"
      variant="outline"
      size="sm"
      title="Turn on Developer mode there, then press Update"
      @click="openExtensionsPage"
    >
      <ExternalLink /> Update in Chrome
    </Button>
    <Button v-else variant="outline" size="sm" :disabled="checking" @click="check">
      <Spinner v-if="checking" /><RefreshCw v-else /> Check for updates
    </Button>
  </SettingsRow>
</template>
