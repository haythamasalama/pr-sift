<script setup lang="ts">
import { ArrowUpRight, ExternalLink, RefreshCw, RotateCw } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import BrandLogo from '../../components/BrandLogo.vue'
import { openPage } from '../../lib/extension'
import { FEEDBACK_URL, WEBSITE_URL } from '../../lib/links'
import { REVIEWS_URL } from '../../lib/updates'
import { useUpdates } from '../updates/useUpdates'
import SettingsSection from './SettingsSection.vue'

const { page = false } = defineProps<{ page?: boolean }>()
const { version, ready, checking, status, throttled, check, restart, openExtensionsPage } = useUpdates()

// The review's window has Website in its side list already.
const LINKS = [
  { label: 'Send feedback', href: FEEDBACK_URL },
  ...(page ? [{ label: 'Website', href: WEBSITE_URL }] : []),
  { label: 'Rate PR Sift', href: REVIEWS_URL },
]
</script>

<template>
  <SettingsSection id="about" title="About" description="Your version, updates and data." :page="page">
    <div class="flex flex-col gap-6" :class="page ? 'py-5' : 'pt-3'">
      <div class="flex flex-wrap items-center gap-3.5">
        <BrandLogo class="size-9 shrink-0" />
        <div class="flex min-w-40 flex-1 flex-col gap-0.5">
          <h3 class="text-[13px] leading-5 font-semibold">PR Sift</h3>
          <p class="text-xs text-muted-foreground" aria-live="polite">
            Version {{ version }} · {{ status || 'Chrome updates it on its own.' }}
            <template v-if="ready"> Reload open GitHub tabs afterwards.</template>
          </p>
        </div>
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
      </div>

      <div class="flex flex-col">
        <h3 class="pb-1 text-[13px] font-medium">Your data</h3>
        <div class="flex flex-col divide-y border-y" data-reset><slot /></div>
      </div>

      <p class="-ml-2 flex flex-wrap gap-1" data-about-links>
        <Button variant="ghost" size="sm" class="px-2 font-normal text-muted-foreground" @click="openPage('welcome')"
          >See the welcome again</Button
        >
        <Button v-for="link in LINKS" :key="link.label" as-child variant="ghost" size="sm" class="px-2 font-normal text-muted-foreground"
          ><a :href="link.href" target="_blank" rel="noopener noreferrer">{{ link.label }} <ArrowUpRight class="size-3.5" /></a
        ></Button>
      </p>
    </div>
  </SettingsSection>
</template>
