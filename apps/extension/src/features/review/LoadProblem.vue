<script setup lang="ts">
import { computed, shallowRef, type Component } from 'vue'
import { useIntervalFn } from '@vueuse/core'
import {
  CircleAlert,
  CloudAlert,
  Copy,
  ExternalLink,
  FileQuestionMark,
  Hourglass,
  KeyRound,
  LockKeyhole,
  RefreshCw,
  ServerCrash,
  ShieldExclamationPoint,
  Timer,
  WifiOff,
} from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { openOptions } from '../../lib/extension'
import { CREATE_TOKEN_URL, GITHUB_STATUS_URL, TOKENS_URL } from '../../lib/links'
import { clock, type Problem } from './problem'

const { problem, owner, repo, url } = defineProps<{ problem: Problem; owner: string; repo: string; url: string }>()
const emit = defineEmits<{ retry: [] }>()

interface Screen {
  icon: Component
  tone: string
  title: string
  text: string
}

const WAIT = 'text-attention'
const STOP = 'text-destructive'
const CALM = 'text-muted-foreground'

const now = shallowRef(Date.now())
useIntervalFn(() => (now.value = Date.now()), 15_000)
const minutes = computed(() => Math.max(1, Math.ceil(((problem.until ?? 0) - now.value) / 60_000)))

const screen = computed<Screen>(() => {
  switch (problem.kind) {
    case 'offline':
      return { icon: WifiOff, tone: WAIT, title: 'No internet connection', text: 'The review opens by itself once you are back online.' }
    case 'timeout':
      return {
        icon: Hourglass,
        tone: WAIT,
        title: 'GitHub is taking too long to answer',
        text: 'Your connection may be slow. PR Sift keeps trying.',
      }
    case 'network':
      return {
        icon: CloudAlert,
        tone: WAIT,
        title: 'Could not reach GitHub',
        text: 'Check your internet, VPN or proxy. PR Sift keeps trying.',
      }
    case 'down':
      return {
        icon: ServerCrash,
        tone: WAIT,
        title: 'GitHub is having a problem',
        text: 'This is on GitHub’s side, not yours. PR Sift keeps trying.',
      }
    case 'limit': {
      const hourly = problem.status === 403 && !/secondary/i.test(problem.detail)
      return {
        icon: Timer,
        tone: WAIT,
        title: 'GitHub asked PR Sift to wait',
        text: `${hourly ? 'Your token used all its requests for this hour.' : 'It got many requests in a short time.'} The review opens by itself at ${clock(problem.until ?? 0)}.`,
      }
    }
    case 'token':
      return {
        icon: KeyRound,
        tone: STOP,
        title: 'Your GitHub token stopped working',
        text: 'It expired or was deleted on GitHub. Add a new one and the review opens by itself.',
      }
    case 'connect':
      return {
        icon: KeyRound,
        tone: CALM,
        title: 'Connect GitHub to open this review',
        text: 'GitHub didn’t give this page the changes. PR Sift can read them with a token instead.',
      }
    case 'access':
      return {
        icon: LockKeyhole,
        tone: STOP,
        title: `Your token can’t see ${owner}/${repo}`,
        text: 'Use a classic token with the repo scope, from an account that can open this repository.',
      }
    case 'sso':
      return {
        icon: ShieldExclamationPoint,
        tone: STOP,
        title: `${owner} uses single sign-on`,
        text: `On GitHub, find your token, choose Configure SSO and authorize ${owner}. Then try again.`,
      }
    case 'missing':
      return {
        icon: FileQuestionMark,
        tone: CALM,
        title: 'This pull request can’t be opened',
        text: 'It may have been deleted, or your GitHub account can’t see it.',
      }
    case 'updated':
      return {
        icon: RefreshCw,
        tone: CALM,
        title: 'PR Sift was updated',
        text: 'Reload this page to keep going. Your notes and viewed files stay.',
      }
    default:
      return {
        icon: CircleAlert,
        tone: STOP,
        title: 'Could not load this pull request',
        text: problem.status ? `GitHub said: “${problem.detail}”` : problem.detail,
      }
  }
})

const badToken = computed(() => problem.kind === 'token' || problem.kind === 'access')
const retries = computed(() => !badToken.value && problem.kind !== 'updated')
const reload = () => location.reload()

const copied = shallowRef(false)
async function copyDetails() {
  const { version } = chrome.runtime.getManifest()
  const lines = [
    `PR Sift ${version}`,
    screen.value.title,
    problem.detail,
    problem.status ? `Status ${problem.status}` : '',
    navigator.userAgent,
  ]
  await navigator.clipboard.writeText(lines.filter(Boolean).join('\n'))
  copied.value = true
}
</script>

<template>
  <Empty role="alert" class="mx-auto mt-16 max-w-md flex-none border-0">
    <EmptyHeader>
      <EmptyMedia variant="icon"><component :is="screen.icon" :class="screen.tone" /></EmptyMedia>
      <EmptyTitle class="text-sm">{{ screen.title }}</EmptyTitle>
      <EmptyDescription class="text-balance break-words">{{ screen.text }}</EmptyDescription>
    </EmptyHeader>
    <div class="flex flex-wrap justify-center gap-2">
      <Button v-if="badToken" @click="openOptions('token')"><KeyRound /> Update token</Button>
      <Button v-else-if="problem.kind === 'connect'" @click="openOptions('token')">Connect GitHub</Button>
      <Button v-else-if="problem.kind === 'updated'" @click="reload"><RefreshCw /> Reload the page</Button>
      <Button v-else-if="problem.kind === 'sso'" as-child
        ><a :href="TOKENS_URL" target="_blank" rel="noopener noreferrer">Open my tokens <ExternalLink /></a
      ></Button>
      <Button v-else-if="problem.kind === 'missing'" as-child
        ><a :href="url" target="_blank" rel="noopener noreferrer">Open on GitHub <ExternalLink /></a
      ></Button>
      <Button v-if="badToken" variant="outline" as-child
        ><a :href="CREATE_TOKEN_URL" target="_blank" rel="noopener noreferrer">Create a token <ExternalLink /></a
      ></Button>
      <Button v-if="retries" variant="outline" @click="emit('retry')"><RefreshCw /> Try again</Button>
      <Button v-if="problem.kind === 'down'" variant="outline" as-child
        ><a :href="GITHUB_STATUS_URL" target="_blank" rel="noopener noreferrer">GitHub status <ExternalLink /></a
      ></Button>
      <Button v-if="problem.kind === 'unknown'" variant="outline" @click="copyDetails"
        ><Copy /> {{ copied ? 'Copied' : 'Copy details' }}</Button
      >
    </div>
    <p v-if="problem.kind === 'limit'" class="text-xs text-muted-foreground">
      About {{ minutes }} {{ minutes === 1 ? 'minute' : 'minutes' }} left
    </p>
  </Empty>
</template>
