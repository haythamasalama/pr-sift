<script setup lang="ts">
import { Switch } from '@/components/ui/switch'
import { CODE_SIZES, UI_SCALES, useAppearance } from '../appearance/useAppearance'
import SettingsRow from './SettingsRow.vue'
import SizeStepper from './SizeStepper.vue'

const TREE_INDENTS = [0, 2, 4, 6, 8, 10, 12, 16, 20, 24]

const { beside = false } = defineProps<{
  /** The three sizes in one line, each under its name, instead of a row each. */
  beside?: boolean
}>()
const indent = defineModel<number>('indent', { required: true })
const guides = defineModel<boolean>('guides', { required: true })
const { uiScale, setUiScale, codeSize, setCodeSize } = useAppearance()
</script>

<template>
  <div :class="beside ? 'grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-x-3' : 'contents'">
    <SettingsRow id="settings-section-ui-size" data-section="ui-size" label="Interface size" :stacked="beside">
      <SizeStepper
        :class="{ 'w-60': !beside }"
        :model-value="uiScale"
        :stops="UI_SCALES"
        unit="%"
        label="Interface size"
        @update:model-value="setUiScale"
      />
    </SettingsRow>
    <SettingsRow id="settings-section-code-size" data-section="code-size" label="Code size" :stacked="beside">
      <SizeStepper
        :class="{ 'w-60': !beside }"
        :model-value="codeSize"
        :stops="CODE_SIZES"
        unit=" px"
        label="Code size"
        @update:model-value="setCodeSize"
      />
    </SettingsRow>
    <SettingsRow id="settings-section-tree" data-section="tree" label="Folder indent" :stacked="beside">
      <SizeStepper v-model="indent" :class="{ 'w-60': !beside }" :stops="TREE_INDENTS" unit=" px" label="Folder indent" />
    </SettingsRow>
  </div>
  <SettingsRow label="Guide lines" control-id="settings-tree-guides">
    <Switch id="settings-tree-guides" v-model="guides" />
  </SettingsRow>
</template>
