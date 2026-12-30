<script setup lang="ts">
import { computed, onBeforeUnmount, shallowRef } from 'vue'
import BrandMark from '../../components/BrandMark.vue'
import { reduceMotion } from '../../lib/motion'

// Where each name lies in the pile: across and down as a share of the stage from its middle, and how far it is turned.
const PILE: readonly [name: string, x: number, y: number, turn: number][] = [
  ['package-lock.json', -33, -34, -5],
  ['icon.svg', -10, -38, 3],
  ['styles.min.css', 13, -33, -3],
  ['ar.json', 35, -37, 6],
  ['bundle.map', -38, -21, 4],
  ['cart.test.ts', 34, -21, -6],
  ['poetry.lock', -13, -23, -4],
  ['logo.png', 12, -18, 7],
  ['schema.snap', -36, -5, -7],
  ['go.sum', 38, -6, 4],
  ['pnpm-lock.yaml', -12, -8, 5],
  ['en.json', 15, -4, -5],
  ['fixtures.json', -34, 10, 6],
  ['types.d.ts', 35, 9, -4],
  ['composer.lock', 8, 10, 4],
  ['README.md', -14, 8, -6],
  ['avatar.webp', -36, 23, -3],
  ['test_orders.py', 33, 23, 5],
  ['dist/app.js', -13, 22, 3],
]
const KEEP: readonly [name: string, x: number, y: number, turn: number, added: number, removed: number][] = [
  ['checkout.ts', 4, -27, -2, 48, 12],
  ['cart.py', -23, -14, 3, 31, 4],
  ['Order.php', 17, 17, -3, 22, 9],
]
const ALL = 212
const LEFT = 12
const COUNT_MS = 900

const sifted = shallowRef(false)
const count = shallowRef(ALL)
let frame = 0

const label = computed(() => (sifted.value ? 'files to read' : 'files changed'))

function press() {
  sifted.value = !sifted.value
  cancelAnimationFrame(frame)
  const from = count.value
  const to = sifted.value ? LEFT : ALL
  if (reduceMotion()) {
    count.value = to
    return
  }
  const started = performance.now()
  const tick = (now: number) => {
    const t = Math.min(1, (now - started) / COUNT_MS)
    count.value = Math.round(from + (to - from) * (1 - (1 - t) ** 3))
    if (t < 1) frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
}
onBeforeUnmount(() => cancelAnimationFrame(frame))

const lying = (x: number, y: number, turn: number) => ({ '--x': `${x}cqw`, '--y': `${y * 0.86}cqh`, '--turn': `${turn}deg` })
</script>

<template>
  <div class="sift" :data-sifted="sifted">
    <p class="sift-count" role="status">
      <b>{{ count }}</b> {{ label }}
    </p>
    <div class="sift-pile" aria-hidden="true">
      <span v-for="([name, x, y, turn], i) in PILE" :key="name" class="sift-name" :style="{ ...lying(x, y, turn), '--i': i }">{{
        name
      }}</span>
      <span
        v-for="([name, x, y, turn, added, removed], i) in KEEP"
        :key="name"
        class="sift-name sift-keep"
        :style="{ ...lying(x, y, turn), '--row': i - 1 }"
        >{{ name }} <i class="text-add-fg">+{{ added }}</i> <i class="text-del-fg">−{{ removed }}</i></span
      >
      <p class="sift-more">and {{ LEFT - KEEP.length }} more</p>
    </div>
    <div class="sift-press">
      <button type="button" class="welcome-pill" :data-waiting="!sifted" :aria-pressed="sifted" @click="press">
        <BrandMark viewBox="11.5 12 77 77" /> PR Sift
      </button>
      <p>{{ sifted ? 'You’ll see this same button on GitHub.' : 'Press it' }}</p>
    </div>
  </div>
</template>
