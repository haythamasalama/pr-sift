<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef } from 'vue'
import { parseChangelog } from '@pr-sift/core'
import changelog from '../../../../../CHANGELOG.md?raw'
import ClipStage from '../../components/ClipStage.vue'
import { currentVersion } from '../../lib/updates'
import { RELEASES } from './releases'

defineProps<{ dark: boolean }>()

const RELEASES_PAGE = 'https://github.com/haythamasalama/pr-sift/releases'
/** A version with less than this is a fix or two, and takes one row. */
const WORTH_A_SECTION = 3

const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en', { timeZone: 'UTC', ...options })
const day = format({ day: 'numeric', month: 'long' })
const monthName = format({ month: 'long' })

const current = currentVersion()
const dates = new Map(parseChangelog(changelog).map((release) => [release.version, release.date]))
const newestDate = [...dates.values()].find(Boolean)!

const months = computed(() => {
  const groups: { id: string; name: string; year: string; releases: ((typeof RELEASES)[number] & { day: string; big: boolean })[] }[] = []
  for (const release of RELEASES) {
    const date = dates.get(release.version)
    // Not released yet: it stands with the newest ones.
    const at = date || newestDate
    const id = at.slice(0, 7)
    if (groups.at(-1)?.id !== id) groups.push({ id, name: monthName.format(new Date(at)), year: at.slice(0, 4), releases: [] })
    groups.at(-1)!.releases.push({
      ...release,
      day: date ? day.format(new Date(date)) : 'This update',
      big: release.items.length >= WORTH_A_SECTION,
    })
  }
  return groups
})

const body = useTemplateRef<HTMLElement>('body')
const shown = shallowRef(months.value[0]!.id)
function follow() {
  const passed = [...(body.value?.querySelectorAll<HTMLElement>('[data-month]') ?? [])].filter((m) => m.getBoundingClientRect().top < 200)
  shown.value = passed.at(-1)?.dataset.month ?? months.value[0]!.id
}
// The page's address already says which page it is, so a month is scrolled to and not linked.
const jump = (id: string) => body.value?.querySelector(`[data-month="${id}"]`)?.scrollIntoView({ behavior: 'smooth' })
onMounted(() => window.addEventListener('scroll', follow, { passive: true }))
onBeforeUnmount(() => window.removeEventListener('scroll', follow))
</script>

<template>
  <main class="log">
    <nav class="log-months" aria-label="Months">
      <template v-for="(m, i) in months" :key="m.id">
        <b v-if="m.year !== months[i - 1]?.year">{{ m.year }}</b>
        <button type="button" :aria-current="m.id === shown ? 'true' : undefined" @click="jump(m.id)">{{ m.name }}</button>
      </template>
    </nav>
    <div ref="body">
      <h1>Changelog</h1>
      <section v-for="m in months" :key="m.id" class="log-month" :data-month="m.id" :aria-label="`${m.name} ${m.year}`">
        <article v-for="r in m.releases" :id="`v${r.version}`" :key="r.version" class="log-release" :data-big="r.big">
          <p class="log-when">
            <code>{{ r.version }}</code> {{ r.day }} <b v-if="r.version === current">You have this one</b>
          </p>
          <div class="log-words">
            <h2>{{ r.title }}</h2>
            <p v-if="r.text" class="log-text">{{ r.text }}</p>
            <dl v-if="r.items.length > 1">
              <div v-for="item in r.items" :key="item.name">
                <dt>{{ item.name }}</dt>
                <dd>{{ item.text }}</dd>
              </div>
            </dl>
            <p v-else class="log-text">{{ r.items[0]!.text }}</p>
          </div>
          <ClipStage v-if="r.clip" :id="r.clip.id" :field="r.clip.field" :dark="dark" :label="r.title" />
        </article>
      </section>
      <p class="log-end">Every small detail is in the <a :href="RELEASES_PAGE" class="own-link">release notes on GitHub</a>.</p>
    </div>
  </main>
</template>
