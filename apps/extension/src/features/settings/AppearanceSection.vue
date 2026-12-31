<script setup lang="ts">
import { computed, type Component } from 'vue'
import { Monitor, Moon, RotateCcw, Sun } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import type { ThemeMode } from '../../lib/types'
import { DEFAULTS } from '../../lib/settings'
import { CODE_SIZES, FILE_ICONS, UI_SCALES, useAppearance } from '../appearance/useAppearance'
import CodeSample from './CodeSample.vue'
import CodeThemeSelect from './CodeThemeSelect.vue'
import SegmentedControl from './SegmentedControl.vue'
import SettingsRow from './SettingsRow.vue'
import SettingsSection from './SettingsSection.vue'
import SizeStepper from './SizeStepper.vue'
import ThemeSelect from './ThemeSelect.vue'
import TreeSample from './TreeSample.vue'
import { sectionElementId } from './sections'

const { page = false } = defineProps<{ page?: boolean }>()
const indent = defineModel<number>('indent', { required: true })
const guides = defineModel<boolean>('guides', { required: true })

const TREE_INDENTS = [0, 2, 4, 6, 8, 10, 12, 16, 20, 24]
const MODES: { value: ThemeMode; label: string; icon: Component }[] = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
]

const {
  theme,
  setTheme,
  themeStyle,
  setThemeStyle,
  codeTheme,
  setCodeTheme,
  fileIcons,
  setFileIcons,
  dark,
  uiScale,
  setUiScale,
  codeSize,
  setCodeSize,
} = useAppearance()

/** Light or dark is where you are, not a change of the look, so it neither shows Reset nor goes with it. */
const isDefault = computed(
  () =>
    themeStyle.value === DEFAULTS.themeStyle &&
    codeTheme.value === DEFAULTS.codeTheme &&
    fileIcons.value === DEFAULTS.fileIcons &&
    uiScale.value === DEFAULTS.uiScale &&
    codeSize.value === DEFAULTS.codeSize &&
    indent.value === DEFAULTS.treeIndent &&
    guides.value === DEFAULTS.treeGuides,
)

function reset() {
  setThemeStyle(DEFAULTS.themeStyle)
  setCodeTheme(DEFAULTS.codeTheme)
  setFileIcons(DEFAULTS.fileIcons)
  setUiScale(DEFAULTS.uiScale)
  setCodeSize(DEFAULTS.codeSize)
  indent.value = DEFAULTS.treeIndent
  guides.value = DEFAULTS.treeGuides
}

defineExpose({ isDefault, reset })
</script>

<template>
  <SettingsSection id="appearance" :page="page" title="Appearance">
    <!-- The window has it in its head, beside the name of this part. -->
    <template #action>
      <Button
        v-if="page && !isDefault"
        variant="ghost"
        class="set-b set-icon set-ghost"
        aria-label="Reset appearance"
        title="Reset appearance"
        @click="reset"
        ><RotateCcw
      /></Button>
    </template>
    <div class="set-card">
      <SettingsRow label="Mode">
        <SegmentedControl
          :model-value="theme"
          :options="MODES"
          name="settings-theme"
          label="Mode"
          class="set-wide"
          @update:model-value="setTheme"
        />
      </SettingsRow>
      <SettingsRow :id="sectionElementId('style')" data-section="style" tabindex="-1" label="Theme">
        <ThemeSelect class="set-wide" :model-value="themeStyle" :dark="dark" @update:model-value="setThemeStyle" />
      </SettingsRow>
      <SettingsRow :id="sectionElementId('size')" data-section="size" tabindex="-1" label="Interface size">
        <SizeStepper
          class="set-wide"
          :model-value="uiScale"
          :stops="UI_SCALES"
          unit="%"
          label="Interface size"
          @update:model-value="setUiScale"
        />
      </SettingsRow>
    </div>
    <div class="set-card set-look">
      <h3 class="set-h">Code</h3>
      <CodeSample />
      <SettingsRow :id="sectionElementId('code-colors')" data-section="code-colors" tabindex="-1" label="Colors">
        <CodeThemeSelect :model-value="codeTheme" @update:model-value="setCodeTheme" />
      </SettingsRow>
      <SettingsRow label="Size">
        <SizeStepper :model-value="codeSize" :stops="CODE_SIZES" unit=" px" label="Code size" @update:model-value="setCodeSize" />
      </SettingsRow>
    </div>
    <div :id="sectionElementId('tree')" class="set-card set-look" data-section="tree">
      <h3 class="set-h" tabindex="-1">Files</h3>
      <TreeSample :indent="indent" :guides="guides" />
      <SettingsRow label="Icons" data-section="file-icons">
        <SegmentedControl
          :model-value="fileIcons"
          :options="FILE_ICONS"
          name="settings-file-icons"
          label="File icons"
          @update:model-value="setFileIcons"
        />
      </SettingsRow>
      <SettingsRow label="Indent">
        <SizeStepper v-model="indent" :stops="TREE_INDENTS" unit=" px" label="Folder indent" />
      </SettingsRow>
      <SettingsRow label="Guide lines" control-id="settings-tree-guides">
        <Switch id="settings-tree-guides" v-model="guides" />
      </SettingsRow>
    </div>
  </SettingsSection>
</template>
