<script setup lang="ts">
const { bare = false, short = false } = defineProps<{
  bare?: boolean
  /** Without the comment and the closing bracket, where there is little height. */
  short?: boolean
}>()

type Token = [text: string, tone?: string]
const LINES: { sign: string; tone: string; tokens: Token[] }[] = [
  { sign: ' ', tone: '', tokens: [['// Approve when all pass', 'text-(--hl-comment)']] },
  {
    sign: ' ',
    tone: '',
    tokens: [['function ', 'text-(--hl-keyword)'], ['approve', 'text-(--hl-entity)'], ['(checks) {']],
  },
  {
    sign: ' ',
    tone: '',
    tokens: [['  '], ['const ', 'text-(--hl-keyword)'], ['label', 'text-(--hl-variable)'], [' = '], ["'ready'", 'text-(--hl-string)']],
  },
  {
    sign: '−',
    tone: 'bg-del-bg [&>.sign]:text-del-fg',
    tokens: [
      ['  '],
      ['return ', 'text-(--hl-keyword)'],
      ['checks.'],
      ['length', 'text-(--hl-constant)'],
      [' > '],
      ['0', 'text-(--hl-constant)'],
    ],
  },
  {
    sign: '+',
    tone: 'bg-add-bg [&>.sign]:text-add-fg',
    tokens: [
      ['  '],
      ['return ', 'text-(--hl-keyword)'],
      ['checks.'],
      ['every', 'text-(--hl-entity)'],
      ['('],
      ['isOk', 'text-(--hl-variable)'],
      [')'],
    ],
  },
  { sign: ' ', tone: '', tokens: [['}']] },
]
</script>

<template>
  <div class="min-w-0 overflow-hidden bg-background" :class="bare ? '' : 'rounded-lg border'" aria-label="Preview" role="img">
    <div class="flex h-10 items-center justify-between gap-3 border-b bg-muted px-3">
      <span class="truncate font-mono text-xs text-muted-foreground">src/review/approve.ts</span>
      <span class="flex shrink-0 gap-1.5 text-xs font-medium tabular-nums" aria-hidden="true"
        ><span class="text-add-fg">+1</span><span class="text-del-fg">−1</span></span
      >
    </div>
    <div class="py-1.5 font-mono text-[length:var(--ps-code-size,12px)] leading-[1.6]" aria-hidden="true">
      <div v-for="(line, i) in short ? LINES.slice(1, -1) : LINES" :key="i" class="flex px-3 whitespace-pre" :class="line.tone">
        <span class="sign w-4 shrink-0 text-muted-foreground">{{ line.sign }}</span>
        <span
          ><span v-for="(t, j) in line.tokens" :key="j" :class="t[1]">{{ t[0] }}</span></span
        >
      </div>
    </div>
  </div>
</template>
