<script setup lang="ts">
import { Switch } from '@/components/ui/switch'
import { CODE_SIZES, UI_SCALES, useAppearance } from '../appearance/useAppearance'
import SettingsRow from './SettingsRow.vue'
import SizeStepper from './SizeStepper.vue'

const TREE_INDENTS = [0, 2, 4, 6, 8, 10, 12, 16, 20, 24]

const indent = defineModel<number>('indent', { required: true })
const guides = defineModel<boolean>('guides', { required: true })
const { uiScale, setUiScale, codeSize, setCodeSize } = useAppearance()
</script>

<template>
  <SettingsRow id="settings-section-ui-size" data-section="ui-size" label="Interface size">
    <SizeStepper :model-value="uiScale" :stops="UI_SCALES" unit="%" label="Interface size" @update:model-value="setUiScale" />
  </SettingsRow>
  <SettingsRow id="settings-section-code-size" data-section="code-size" label="Code size">
    <SizeStepper :model-value="codeSize" :stops="CODE_SIZES" unit=" px" label="Code size" @update:model-value="setCodeSize" />
  </SettingsRow>
  <SettingsRow id="settings-section-tree" data-section="tree" label="Folder indent">
    <SizeStepper v-model="indent" :stops="TREE_INDENTS" unit=" px" label="Folder indent" />
  </SettingsRow>
  <SettingsRow label="Guide lines" control-id="settings-tree-guides">
    <Switch id="settings-tree-guides" v-model="guides" />
  </SettingsRow>
</template>
