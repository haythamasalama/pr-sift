<script setup lang="ts">
import { shallowRef } from 'vue'
import { ChevronDown } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import CountBadge from '../../components/CountBadge.vue'
import type { Settings } from '../../lib/types'
import AccountCard from './AccountCard.vue'
import BackupRow from './BackupRow.vue'
import PathChips from './PathChips.vue'
import ResetRow from './ResetRow.vue'
import SettingsRow from './SettingsRow.vue'
import SettingsSection from './SettingsSection.vue'
import UpdateRow from './UpdateRow.vue'
import { sectionElementId } from './sections'

const {
  settings,
  page = false,
  listOpen = false,
} = defineProps<{
  settings: Settings
  page?: boolean
  /** Starts with the list of co-authors open, for who comes from the merge form to change it. */
  listOpen?: boolean
  reset: () => Promise<unknown>
}>()
const autoOpen = defineModel<boolean>('autoOpen', { required: true })
const leaveOut = defineModel<boolean>('leaveOut', { required: true })
const coAuthors = defineModel<string[]>('coAuthors', { required: true })

const open = shallowRef(listOpen)
</script>

<template>
  <SettingsSection id="general" :page="page" title="General">
    <slot />
    <div :id="sectionElementId('updates')" class="set-card" data-section="updates" tabindex="-1"><UpdateRow :page="page" /></div>
    <AccountCard :id="sectionElementId('token')" data-section="token" tabindex="-1" :token-entry="page" />
    <h3 class="set-h">Reviews</h3>
    <div class="set-card">
      <SettingsRow label="Open PR Sift automatically" control-id="settings-auto-open">
        <Switch id="settings-auto-open" v-model="autoOpen" />
      </SettingsRow>
      <div :id="sectionElementId('merging')" data-section="merging" tabindex="-1">
        <SettingsRow label="Leave out AI co-authors" control-id="settings-leave-out">
          <Button v-if="leaveOut" variant="ghost" class="set-b set-ghost" :aria-expanded="open" @click="open = !open">
            Edit list <CountBadge class="set-n" :count="settings.removedCoAuthors.length" /> <ChevronDown class="set-turn" />
          </Button>
          <Switch id="settings-leave-out" v-model="leaveOut" />
        </SettingsRow>
        <PathChips
          v-if="leaveOut && open"
          v-model="coAuthors"
          class="set-paths-in"
          label="Co-authors to leave out"
          add-label="Add a name or email"
          placeholder="+ Name or email"
        />
      </div>
    </div>
    <h3 class="set-h">Your data</h3>
    <div class="set-card">
      <BackupRow />
      <ResetRow :reset="reset" />
    </div>
  </SettingsSection>
</template>
