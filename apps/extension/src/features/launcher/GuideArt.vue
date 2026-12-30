<script setup lang="ts">
import BrandLogo from '../../components/BrandLogo.vue'
import GithubMark from '../../components/GithubMark.vue'
import NewsArt from '../news/NewsArt.vue'

/** The picture of the cards that show a new user the way, in the shapes of the ones about something new. */
defineProps<{ place: 'pr' | 'list' | 'code' | 'elsewhere' }>()
const FILES = ['.ts', '.vue', '.md']
</script>

<template>
  <NewsArt v-if="place === 'list'" id="pulls" />
  <div v-else class="news-art" data-art="open" aria-hidden="true">
    <span v-if="place === 'elsewhere'" class="news-tile"><GithubMark /></span>
    <template v-else>
      <span v-for="type in FILES" :key="type" class="news-tile news-file">{{ type }}</span>
    </template>
    <i />
    <BrandLogo class="news-logo" />
  </div>
</template>
