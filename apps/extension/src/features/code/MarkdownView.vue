<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue'
import { RefreshCw } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAppearance } from '../appearance/useAppearance'
import { markdownHtml, placeOf } from './markdown'
import type { Place } from './place'
import { readMarkdown, type CodeTree, type RepoRef } from './source'

const {
  path,
  repo,
  tree,
  heading = '',
} = defineProps<{
  path: string
  repo: RepoRef
  tree: CodeTree
  /** The heading a link asked for. */
  heading?: string
}>()
const emit = defineEmits<{ open: [place: Place] }>()

const { dark } = useAppearance()
const html = shallowRef<string | null>(null)
const failed = shallowRef(false)
const shown = computed(() => (html.value === null ? '' : markdownHtml(html.value, { repo, tree, path }, dark.value)))

const el = useTemplateRef<HTMLElement>('el')
function scrollTo(name: string) {
  const target = [...(el.value?.querySelectorAll<HTMLElement>('[data-heading]') ?? [])].find((h) => h.dataset.heading === name)
  target?.scrollIntoView({ block: 'start' })
}

async function read() {
  const wanted = path
  const from = tree
  failed.value = false
  html.value = null
  const result = await readMarkdown(repo, from, wanted).catch(() => null)
  if (wanted !== path || from !== tree) return
  html.value = result
  failed.value = result === null
  await nextTick()
  if (heading) scrollTo(heading)
}
watch([() => path, () => tree.at], read, { immediate: true })

function follow(event: MouseEvent) {
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[href]')
  // With a key held the browser opens a new tab, as on any page.
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const place = placeOf(link.href, { repo, tree })
  if (!place) return
  event.preventDefault()
  if (place.path === path && place.heading) scrollTo(place.heading)
  else emit('open', place)
}

const LINES = [72, 94, 88, 61, 0, 90, 83, 47, 0, 92, 78, 86, 39]
</script>

<template>
  <div class="mx-auto max-w-[884px] px-6 py-6 sm:px-8">
    <div v-if="failed" class="flex items-center gap-3 text-xs text-muted-foreground">
      Could not show the preview.
      <Button variant="outline" size="xs" @click="read"><RefreshCw /> Try again</Button>
    </div>
    <div v-else-if="html === null" role="status" aria-label="Loading preview" class="flex flex-col gap-3">
      <Skeleton class="mb-3 h-7 w-2/5" />
      <template v-for="(width, i) in LINES" :key="i">
        <Skeleton v-if="width" class="h-3" :style="{ width: `${width}%` }" />
        <Skeleton v-else class="mt-4 mb-1 h-5 w-1/4" />
      </template>
    </div>
    <article v-else ref="el" class="ps-markdown ps-readme" dir="auto" @click="follow" v-html="shown" />
  </div>
</template>
