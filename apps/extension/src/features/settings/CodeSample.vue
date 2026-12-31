<script setup lang="ts">
import { useAppearance } from '../appearance/useAppearance'

const { dark, rootAttrs } = useAppearance()

type Token = [text: string, tone?: string]
const LINES: { sign: string; kind?: 'add' | 'del'; tokens: Token[] }[] = [
  { sign: ' ', tokens: [['// All checks pass', 'text-(--hl-comment)']] },
  { sign: ' ', tokens: [['function ', 'text-(--hl-keyword)'], ['approve', 'text-(--hl-entity)'], ['(checks) {']] },
  {
    sign: ' ',
    tokens: [['  '], ['const ', 'text-(--hl-keyword)'], ['label', 'text-(--hl-variable)'], [' = '], ["'ready'", 'text-(--hl-string)']],
  },
  {
    sign: '−',
    kind: 'del',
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
    kind: 'add',
    tokens: [
      ['  '],
      ['return ', 'text-(--hl-keyword)'],
      ['checks.'],
      ['every', 'text-(--hl-entity)'],
      ['('],
      ['ok', 'text-(--hl-variable)'],
      [')'],
    ],
  },
  { sign: ' ', tokens: [['}']] },
]
</script>

<template>
  <!-- A root of its own: on the settings page only the samples take the theme that is picked. -->
  <div class="ps-root set-sample set-sample-code" :class="{ dark }" v-bind="rootAttrs" aria-hidden="true">
    <div class="font-mono">
      <div v-for="(line, i) in LINES" :key="i" class="set-line" :data-kind="line.kind">
        <span>{{ line.sign }}</span><span
          ><span v-for="(t, j) in line.tokens" :key="j" :class="t[1]">{{ t[0] }}</span></span
        >
      </div>
    </div>
  </div>
</template>
