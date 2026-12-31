<script setup lang="ts">
import { plainClick } from '../nav/clicks'
import { useOpenCode } from '../nav/shell'

/** The way from a pull request to its repository, which opens beside the list. */
const { owner, repo } = defineProps<{ owner: string; repo: string }>()

const openCode = useOpenCode()
function open(event: MouseEvent) {
  if (openCode) plainClick(event, () => openCode({ page: { owner, repo, kind: 'root', rest: '' } }))
}
</script>

<template>
  <a :href="`/${owner}/${repo}`" class="text-inherit no-underline outline-none" @click="open"><slot /></a>
</template>
