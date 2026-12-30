<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { FileCode2, Folder, RotateCcw } from '@lucide/vue'
import { filterFiles, folderOf, hideFolder, NO_FILTER, pressType, SAMPLE_FILES } from './sampleFiles'

const TYPES = [...new Set(SAMPLE_FILES.map((f) => f.type))].map((type) => ({
  type,
  count: SAMPLE_FILES.filter((f) => f.type === type).length,
}))
const FOLDERS = [...new Set(SAMPLE_FILES.map((f) => folderOf(f.path)))]

const filter = shallowRef(NO_FILTER)
const shown = computed(() => filterFiles(filter.value))
const tree = computed(() =>
  FOLDERS.map((name) => ({
    name,
    hidden: filter.value.hiddenFolders.includes(name),
    files: shown.value.filter((f) => folderOf(f.path) === name),
  })).filter((folder) => folder.hidden || folder.files.length),
)

const stateOf = (type: string) => {
  if (filter.value.hiddenTypes.includes(type)) return 'hidden'
  return filter.value.only.includes(type) ? 'only' : undefined
}

// What to try next, until both ways of hiding were used.
const next = computed(() => {
  if (!filter.value.hiddenTypes.length) return { at: '.json', text: 'Hold Shift and click .json' }
  if (!filter.value.hiddenFolders.length) return { at: 'tests', text: 'Now Shift-click the tests folder' }
  return null
})

const hides = (e: MouseEvent) => e.shiftKey || e.altKey || e.ctrlKey || e.metaKey
const onType = (type: string, hide: boolean) => (filter.value = pressType(filter.value, type, hide))
const onFolder = (name: string, hide: boolean) => {
  if (hide || filter.value.hiddenFolders.includes(name)) filter.value = hideFolder(filter.value, name)
}
</script>

<template>
  <div class="demo-card filter">
    <div class="filter-types">
      <button
        v-for="t in TYPES"
        :key="t.type"
        type="button"
        :data-type="t.type"
        :data-state="stateOf(t.type)"
        :data-next="next?.at === t.type"
        @click="onType(t.type, hides($event))"
        @contextmenu.prevent="onType(t.type, true)"
      >
        {{ t.type }} <span>{{ t.count }}</span>
      </button>
      <button v-if="filter !== NO_FILTER" type="button" class="filter-reset" @click="filter = NO_FILTER"><RotateCcw /> Show all</button>
    </div>
    <ul class="filter-tree">
      <li v-for="folder in tree" :key="folder.name">
        <button
          type="button"
          class="filter-folder"
          :data-folder="folder.name"
          :data-state="folder.hidden ? 'hidden' : undefined"
          :data-next="next?.at === folder.name"
          @click="onFolder(folder.name, hides($event))"
          @contextmenu.prevent="onFolder(folder.name, true)"
        >
          <Folder /> {{ folder.name }}
        </button>
        <span v-for="f in folder.files" :key="f.path" class="filter-file"><FileCode2 /> {{ f.path.slice(folder.name.length + 1) }}</span>
      </li>
    </ul>
    <p class="demo-foot" role="status">
      <b>{{ shown.length }} of {{ SAMPLE_FILES.length }} files</b>
      <span>{{ next ? next.text : 'They stay hidden on every pull request.' }}</span>
    </p>
  </div>
</template>
