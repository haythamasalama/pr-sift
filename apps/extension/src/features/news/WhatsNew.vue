<script setup lang="ts">
import ClipStage from '../../components/ClipStage.vue'
import { openOptions } from '../../lib/extension'
import { STORIES } from './stories'

defineProps<{ dark: boolean }>()
</script>

<template>
  <main class="news">
    <template v-for="(story, s) in STORIES" :key="story.version">
      <header v-if="s === 0" class="news-head">
        <p>Version {{ story.version }}</p>
        <h1>{{ story.title }}</h1>
        <p>{{ story.text }}</p>
      </header>
      <p v-else class="news-earlier">Earlier, in {{ story.version }}</p>
      <section v-for="f in story.features" :key="f.clip" class="news-feature">
        <ClipStage :id="f.clip" :field="f.field" :dark="dark" :label="`${f.title}. ${f.text[0]}`" />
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
    </template>
    <a href="#changelog" class="own-button own-button-soft">See every version</a>
  </main>
</template>
