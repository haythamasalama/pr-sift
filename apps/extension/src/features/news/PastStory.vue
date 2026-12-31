<script setup lang="ts">
import ClipStage from '../../components/ClipStage.vue'
import { WIDE_CLIPS } from '../../lib/clips'
import { openOptions } from '../../lib/extension'
import type { Story } from './stories'

/** What an earlier version brought, with a film for each part. */
defineProps<{ story: Story; dark: boolean }>()
</script>

<template>
  <main class="news">
    <header class="news-head">
      <p>Version {{ story.version }}</p>
      <h1>{{ story.title }}</h1>
      <p>{{ story.text }}</p>
    </header>
    <section v-for="f in story.features" :key="f.clip" class="news-feature" :data-wide="WIDE_CLIPS.has(f.clip)">
      <ClipStage :id="f.clip" :dark="dark" :label="`${f.title}. ${f.text[0]}`" />
      <div>
        <h2>{{ f.title }}</h2>
        <p v-for="t in f.text" :key="t">{{ t }}</p>
        <p class="news-where"><span>Where to find it</span>{{ f.where }}</p>
        <template v-if="f.action">
          <a v-if="'href' in f.action" :href="f.action.href" class="own-button own-button-small">{{ f.action.label }}</a>
          <button v-else type="button" class="own-button own-button-small" @click="openOptions(f.action.settings)">
            {{ f.action.label }}
          </button>
        </template>
      </div>
    </section>
    <a href="#new" class="own-button own-button-soft">See what’s new now</a>
  </main>
</template>
