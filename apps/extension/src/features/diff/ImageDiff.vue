<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, useTemplateRef, watch } from 'vue'
import { ExternalLink, ImageOff } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { PrFile } from '../../lib/types'
import { useFileContext } from './fileContext'
import { imageType } from './imageType'

const {
  file,
  githubUrl,
  plain = false,
} = defineProps<{
  file: PrFile
  githubUrl: string
  /** The picture as it is, with nothing to compare. */
  plain?: boolean
}>()

type Side = 'before' | 'after'
interface Picture {
  url: string
  bytes: number
  size: string
  failed: boolean
}

const context = useFileContext()
const sides = computed<Side[]>(() =>
  plain || file.status === 'added' ? ['after'] : file.status === 'removed' ? ['before'] : ['before', 'after'],
)
const LABEL: Record<Side, string> = { before: 'Before', after: 'After' }

const empty = (): Picture => ({ url: '', bytes: 0, size: '', failed: false })
const pictures = reactive<Record<Side, Picture>>({ before: empty(), after: empty() })
let run = 0

function drop() {
  run++
  for (const side of ['before', 'after'] as const) {
    if (pictures[side].url) URL.revokeObjectURL(pictures[side].url)
    pictures[side] = empty()
  }
}

async function load(side: Side, current: number) {
  try {
    if (!context?.loadImage) throw new Error('No source')
    // Shown through an img from a blob, so a script inside an SVG never runs.
    const blob = new Blob(await context.loadImage(file, side), { type: imageType(file.filename) ?? '' })
    if (current !== run) return
    pictures[side].bytes = blob.size
    pictures[side].url = URL.createObjectURL(blob)
  } catch {
    if (current === run) pictures[side].failed = true
  }
}

const el = useTemplateRef<HTMLElement>('el')
let near = false
function start() {
  if (!near || !context?.canExpand.value) return
  drop()
  for (const side of sides.value) void load(side, run)
}

// Pictures can be heavy, so unlike the code they wait until the card is close to the screen.
let observer: IntersectionObserver | undefined
onMounted(() => {
  observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      observer?.disconnect()
      near = true
      start()
    },
    { rootMargin: '600px 0px' },
  )
  if (el.value) observer.observe(el.value)
})
watch([() => file.hash, () => context?.canExpand.value], start)
onBeforeUnmount(() => {
  observer?.disconnect()
  drop()
})

function measured(side: Side, event: Event) {
  const { naturalWidth, naturalHeight } = event.target as HTMLImageElement
  if (naturalWidth) pictures[side].size = `${naturalWidth} × ${naturalHeight}`
}

function weight(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  return bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`
}
</script>

<template>
  <div ref="el" data-image class="grid gap-3 p-3" :class="sides.length > 1 ? 'grid-cols-2' : ''">
    <figure v-for="side in sides" :key="side" class="flex min-w-0 flex-col gap-2">
      <figcaption
        v-if="sides.length > 1"
        class="text-center text-xs font-medium"
        :class="side === 'before' ? 'text-del-fg' : 'text-add-fg'"
      >
        {{ LABEL[side] }}
      </figcaption>
      <div
        v-if="pictures[side].failed"
        class="flex min-h-40 flex-1 flex-col items-center justify-center gap-2 rounded-md border bg-muted/40 p-4 text-xs text-muted-foreground"
      >
        <ImageOff class="size-5" />
        <span>Could not show this picture</span>
        <Button variant="outline" size="xs" as-child
          ><a :href="githubUrl" target="_blank" rel="noreferrer"><ExternalLink /> Open on GitHub</a></Button
        >
      </div>
      <div
        v-else-if="pictures[side].url"
        class="flex min-h-40 flex-1 flex-col items-center justify-center gap-3 rounded-md bg-muted/40 p-6"
      >
        <!-- As on GitHub: squares only behind the picture, light in both modes so an icon drawn in black still shows. -->
        <img
          :src="pictures[side].url"
          :alt="plain ? file.filename : `${file.filename}, ${LABEL[side].toLowerCase()}`"
          class="max-h-96 max-w-full border bg-[conic-gradient(#e5e5e5_25%,#fff_0_50%,#e5e5e5_0_75%,#fff_0)] bg-size-[10px_10px] object-contain"
          :class="plain ? '' : side === 'before' ? 'border-del-fg' : 'border-add-fg'"
          @load="measured(side, $event)"
          @error="pictures[side].failed = true"
        />
        <span class="text-xs text-muted-foreground tabular-nums"
          ><template v-if="pictures[side].size">{{ pictures[side].size }} · </template>{{ weight(pictures[side].bytes) }}</span
        >
      </div>
      <Skeleton v-else class="h-40 w-full" />
    </figure>
  </div>
</template>
