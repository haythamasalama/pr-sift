<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { ArrowRight } from '@lucide/vue'
import { PULLS_URL } from '../../lib/links'
import ScrollStory from '../story/ScrollStory.vue'
import ThemeNames from '../story/ThemeNames.vue'
import { CHAPTERS } from './everything'
import { LATEST, STORIES } from './stories'

defineProps<{ dark: boolean }>()
const told = useTemplateRef<InstanceType<typeof ScrollStory>>('told')
const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
</script>

<template>
  <main class="fresh">
    <ScrollStory ref="told" :chapters="CHAPTERS" :dark="dark">
      <p>PR Sift {{ LATEST.version }}</p>
      <h1>{{ LATEST.title }}</h1>
      <p>{{ LATEST.text }}</p>
      <button type="button" class="fresh-since" @click="told?.open(LATEST.fresh.part)">
        New in {{ LATEST.version }}: {{ LATEST.fresh.name }} <ArrowRight />
      </button>
      <template #parts><button type="button" @click="goTo('themes')">Themes</button></template>
    </ScrollStory>

    <ThemeNames play><h2>Nine ways to wear it.</h2></ThemeNames>

    <section id="since" class="fresh-small">
      <h2>New in {{ LATEST.since.version }}</h2>
      <dl>
        <div v-for="item in LATEST.since.items" :key="item.name">
          <dt>{{ item.name }}</dt>
          <dd>{{ item.text }}</dd>
        </div>
      </dl>
    </section>

    <section class="fresh-small">
      <h2>And the small things</h2>
      <dl>
        <div v-for="item in LATEST.also" :key="item.name">
          <dt>{{ item.name }}</dt>
          <dd>{{ item.text }}</dd>
        </div>
      </dl>
    </section>

    <section class="fresh-end">
      <h2>Now open one.</h2>
      <a :href="PULLS_URL" class="own-button">Open my pull requests <ArrowRight /></a>
      <nav aria-label="Earlier versions">
        <a v-for="story in STORIES" :key="story.version" :href="`#${story.version}`"
          ><span>{{ story.version }}</span
          >{{ story.title }}</a
        >
        <a href="#changelog"><span>All</span>Every version, in the Changelog</a>
      </nav>
    </section>
  </main>
</template>
