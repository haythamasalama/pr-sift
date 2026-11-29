<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'

// A size that snaps to stops, each labelled under the rail. Click or drag along the rail; arrow keys step, Home and End go to the ends.
const { stops, modelValue, unit, label } = defineProps<{ stops: number[]; modelValue: number; unit: string; label: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: number] }>()

const rail = useTemplateRef<HTMLElement>('rail')
const at = computed(() => Math.max(0, stops.indexOf(modelValue)))
const left = (i: number) => `${(i / (stops.length - 1)) * 100}%`
const text = (v: number) => `${v}${unit}`

function go(i: number) {
  const value = stops[Math.min(stops.length - 1, Math.max(0, i))]!
  if (value !== modelValue) emit('update:modelValue', value)
}

function fromPointer(e: PointerEvent) {
  const box = rail.value?.getBoundingClientRect()
  if (!box?.width) return
  go(Math.round(((e.clientX - box.left) / box.width) * (stops.length - 1)))
}

function onDown(e: PointerEvent) {
  if (e.button !== 0) return
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  ;(e.currentTarget as HTMLElement).focus()
  fromPointer(e)
}

function onMove(e: PointerEvent) {
  if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) fromPointer(e)
}

function onKey(e: KeyboardEvent) {
  const next =
    e.key === 'ArrowRight' || e.key === 'ArrowUp'
      ? at.value + 1
      : e.key === 'ArrowLeft' || e.key === 'ArrowDown'
        ? at.value - 1
        : e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? stops.length - 1
            : null
  if (next === null) return
  e.preventDefault()
  go(next)
}
</script>

<template>
  <div class="flex w-72 max-w-full items-start gap-3">
    <div class="flex h-4 w-4 shrink-0 items-center justify-center"><slot name="small" /></div>
    <div class="min-w-0 flex-1">
      <div
        role="slider"
        tabindex="0"
        :aria-label="label"
        :aria-valuemin="stops[0]"
        :aria-valuemax="stops[stops.length - 1]"
        :aria-valuenow="modelValue"
        :aria-valuetext="text(modelValue)"
        class="group/rail relative h-4 cursor-pointer touch-none rounded-full outline-none select-none"
        @keydown="onKey"
        @pointerdown="onDown"
        @pointermove="onMove"
      >
        <div ref="rail" class="absolute inset-x-1.5 top-1/2 h-1 -translate-y-1/2 rounded-full bg-input">
          <div class="absolute inset-y-0 left-0 rounded-full bg-primary transition-[width] duration-150" :style="{ width: left(at) }" />
          <i
            v-for="(v, i) in stops"
            :key="v"
            class="absolute top-1/2 -ml-0.5 size-1 -translate-y-1/2 rounded-full"
            :class="i <= at ? 'bg-primary-foreground/60' : 'bg-muted-foreground/40'"
            :style="{ left: left(i) }"
          />
          <div
            class="absolute top-1/2 -ml-2 size-4 -translate-y-1/2 rounded-full border-2 border-primary bg-background shadow-sm transition-[left,box-shadow] duration-150 group-hover/rail:ring-3 group-hover/rail:ring-ring/30 group-focus-visible/rail:ring-3 group-focus-visible/rail:ring-ring/50"
            :style="{ left: left(at) }"
          />
        </div>
      </div>
      <div class="relative mx-1.5 mt-1.5 h-4">
        <span
          v-for="(v, i) in stops"
          :key="v"
          class="absolute -translate-x-1/2 text-[11px] whitespace-nowrap tabular-nums"
          :class="v === modelValue ? 'font-medium text-foreground' : 'text-muted-foreground/70'"
          :style="{ left: left(i) }"
          >{{ text(v) }}</span
        >
      </div>
    </div>
    <div class="flex h-4 w-4 shrink-0 items-center justify-center"><slot name="large" /></div>
  </div>
</template>
