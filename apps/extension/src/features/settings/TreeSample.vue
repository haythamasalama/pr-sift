<script setup lang="ts">
import { ChevronDown } from '@lucide/vue'
import { useAppearance } from '../appearance/useAppearance'
import FileIcon from '../icons/FileIcon.vue'

const { indent, guides } = defineProps<{ indent: number; guides: boolean }>()
const { dark, rootAttrs } = useAppearance()
</script>

<template>
  <!-- Drawn like the review's file tree, in the theme that is picked. -->
  <div class="ps-root set-sample" :class="{ dark }" v-bind="rootAttrs" aria-hidden="true">
    <div class="set-tree" :data-guides="guides" :style="{ '--in': `${indent}px` }">
      <p><ChevronDown class="set-open" /><FileIcon path="src" folder class="set-file" />src</p>
      <div>
        <p><ChevronDown class="set-open" /><FileIcon path="features" folder class="set-file" />features</p>
        <div>
          <p class="set-leaf"><FileIcon path="Settings.vue" class="set-file" />Settings.vue</p>
          <p class="set-leaf"><FileIcon path="sections.ts" class="set-file" />sections.ts</p>
        </div>
      </div>
    </div>
  </div>
</template>
