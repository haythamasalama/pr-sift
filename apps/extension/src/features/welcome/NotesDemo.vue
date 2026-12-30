<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { LockKeyhole, Plus } from '@lucide/vue'
import McpMark from '../../components/McpMark.vue'

type Token = [text: string, tone?: string]
const LINES: readonly { n: number; sign?: '+' | '−'; tokens: Token[] }[] = [
  { n: 11, tokens: [['export function ', 'keyword'], ['total', 'entity'], ['(cart: '], ['Cart', 'entity'], [') {']] },
  { n: 12, sign: '−', tokens: [['  return ', 'keyword'], ['cart.'], ['sum', 'variable']] },
  { n: 12, sign: '+', tokens: [['  const ', 'keyword'], ['first', 'variable'], [' = cart.items['], ['0', 'constant'], [']']] },
  {
    n: 13,
    sign: '+',
    tokens: [['  return ', 'keyword'], ['addTax', 'entity'], ['(cart.'], ['sum', 'variable'], [', first.'], ['country', 'variable'], [')']],
  },
]
const NOTED = 2

const STEPS = ['Press + on the line', 'Save the note', 'Ask your AI about it', ''] as const
const step = shallowRef(0)
const hint = computed(() => STEPS[step.value])
</script>

<template>
  <div class="demo-card notes">
    <p class="notes-file">src/total.ts</p>
    <template v-for="(line, i) in LINES" :key="i">
      <div class="notes-line" :data-sign="line.sign">
        <button v-if="i === NOTED && step === 0" type="button" class="notes-plus" aria-label="Add a note on line 12" @click="step = 1">
          <Plus />
        </button>
        <span class="notes-n">{{ line.n }}</span>
        <span class="notes-sign">{{ line.sign }}</span>
        <code
          ><span v-for="(t, j) in line.tokens" :key="j" :style="t[1] ? { color: `var(--hl-${t[1]})` } : undefined">{{ t[0] }}</span></code
        >
      </div>
      <div v-if="i === NOTED && step > 0" class="notes-thread">
        <article class="notes-note">
          <h2>
            You <span><LockKeyhole /> Only you see this</span>
          </h2>
          <p>What if the cart is empty?</p>
          <button v-if="step === 1" type="button" class="own-button own-button-small" @click="step = 2">Save note</button>
        </article>
        <button v-if="step === 2" type="button" class="own-button own-button-small notes-ask" @click="step = 3">
          <McpMark /> Ask your AI
        </button>
        <article v-if="step === 3" class="notes-note notes-answer">
          <h2><McpMark /> Your AI</h2>
          <p>Then <code>first</code> is undefined and line 13 throws. Return 0 before it.</p>
        </article>
      </div>
    </template>
    <p class="demo-foot" role="status">
      <b v-if="hint">{{ hint }}</b>
      <span v-else>Works with Claude, Codex, Cursor and others. Connect yours in Settings › MCP.</span>
    </p>
  </div>
</template>
