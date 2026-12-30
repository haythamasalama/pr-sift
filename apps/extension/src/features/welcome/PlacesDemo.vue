<script setup lang="ts">
import { onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { Check, Puzzle } from '@lucide/vue'
import BrandLogo from '../../components/BrandLogo.vue'
import BrandMark from '../../components/BrandMark.vue'
import GithubMark from '../../components/GithubMark.vue'

// Chrome says whether the icon is pinned but, before version 130, not when that changes, so the page asks now and then.
const PIN_CHECK_MS = 1000
const pinned = shallowRef(false)
let timer = 0

async function checkPin() {
  try {
    pinned.value = (await chrome.action.getUserSettings()).isOnToolbar === true
  } catch {
    clearInterval(timer)
  }
}
onMounted(() => {
  void checkPin()
  timer = window.setInterval(checkPin, PIN_CHECK_MS)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <div class="places">
    <div class="places-window" aria-hidden="true">
      <div class="places-bar">
        <span class="places-address"><GithubMark /> github.com/team/shop/pull/42</span>
        <Puzzle class="places-puzzle" />
        <span class="places-icon"><BrandLogo /></span>
      </div>
      <div class="places-page">
        <p class="places-title">Charge tax by country <span>#42</span></p>
        <p class="places-tabs"><span>Conversation</span><span>Commits</span><b>Files changed</b></p>
        <span v-for="width in ['72%', '54%', '80%', '46%']" :key="width" class="places-line" :style="{ width }" />
        <span class="welcome-pill places-pill"><BrandMark viewBox="11.5 12 77 77" /> PR Sift</span>
      </div>
    </div>
    <ol class="places-list">
      <li>
        <h2><i>1</i> On the pull request</h2>
        <p>The PR Sift button in the bottom corner opens the review.</p>
      </li>
      <li>
        <h2><i>2</i> In the toolbar</h2>
        <p v-if="pinned" class="places-pinned" role="status"><Check /> Pinned. It’s always one click away.</p>
        <p v-else>Click <Puzzle aria-label="the puzzle icon" /> at the top of the browser, then pin PR Sift.</p>
      </li>
    </ol>
  </div>
</template>
