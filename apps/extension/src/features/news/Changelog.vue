<script setup lang="ts">
import { parseChangelog } from '@pr-sift/core'
import changelog from '../../../../../CHANGELOG.md?raw'
import ClipStage from '../../components/ClipStage.vue'
import { currentVersion } from '../../lib/updates'
import { RELEASES, type Release } from './releases'

defineProps<{ dark: boolean }>()

const RELEASES_PAGE = 'https://github.com/haythamasalama/pr-sift/releases'
const WORTH_A_SECTION = 3

const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en', { timeZone: 'UTC', ...options })
const day = format({ day: 'numeric', month: 'long' })
const monthName = format({ month: 'long' })

const current = currentVersion()
const dates = new Map(parseChangelog(changelog).map((release) => [release.version, release.date]))
const newestDate = [...dates.values()].find(Boolean)!

type Dated = Release & { day: string }
// What is worth a look comes first in its month, and the fixes of that month share one quiet list under it.
const months: { id: string; name: string; year: string; big: Dated[]; small: Dated[] }[] = []
for (const release of RELEASES) {
  const date = dates.get(release.version)
  // Not released yet: it stands with the newest ones.
  const at = date || newestDate
  const id = at.slice(0, 7)
  if (months.at(-1)?.id !== id) months.push({ id, name: monthName.format(new Date(at)), year: at.slice(0, 4), big: [], small: [] })
  const month = months.at(-1)!
  const dated = { ...release, day: date ? day.format(new Date(date)) : 'This update' }
  ;(release.items.length >= WORTH_A_SECTION ? month.big : month.small).push(dated)
}
</script>

<template>
  <main class="log">
    <header class="log-head">
      <h1>Changelog</h1>
      <p>Everything new in PR Sift, newest first.</p>
    </header>

    <section v-for="m in months" :key="m.id" class="log-month" :aria-label="`${m.name} ${m.year}`">
      <h2 class="log-name">
        {{ m.name }} <span>{{ m.year }}</span>
      </h2>
      <div>
        <article v-for="r in m.big" :id="`v${r.version}`" :key="r.version" class="log-release log-big">
          <p class="log-when">
            <b>{{ r.version }}</b> {{ r.day }} <i v-if="r.version === current">You have this one</i>
          </p>
          <h3>{{ r.title }}</h3>
          <p v-if="r.text" class="log-text">{{ r.text }}</p>
          <ClipStage v-if="r.clip" :id="r.clip.id" :field="r.clip.field" :dark="dark" :label="r.title" />
          <ul>
            <li v-for="item in r.items" :key="item.name">
              <span class="log-icon"><component :is="item.icon" /></span>
              <h4>{{ item.name }}</h4>
              <p>{{ item.text }}</p>
            </li>
          </ul>
        </article>

        <section v-if="m.small.length" class="log-small" aria-label="Smaller changes">
          <h3>Smaller changes</h3>
          <article v-for="r in m.small" :id="`v${r.version}`" :key="r.version" class="log-release">
            <h4>{{ r.title }}</h4>
            <p>{{ r.items.map((item) => item.text).join(' ') }}</p>
            <p class="log-when">
              <b>{{ r.version }}</b> {{ r.day }} <i v-if="r.version === current">You have this one</i>
            </p>
          </article>
        </section>
      </div>
    </section>

    <p class="log-end">Every small detail is in the <a :href="RELEASES_PAGE" class="own-link">release notes on GitHub</a>.</p>
  </main>
</template>
