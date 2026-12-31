<script setup lang="ts">
import { computed, nextTick, onMounted, onScopeDispose, shallowRef, useTemplateRef, watch } from 'vue'
import { ChevronDown, CircleAlert, ExternalLink, Eye, EyeOff, KeyRound, LogOut } from '@lucide/vue'
import { avatarUrl } from '@pr-sift/core'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import GithubMark from '../../components/GithubMark.vue'
import { onStorageKey, openOptions, storageGet, storageRemove, storageSet } from '../../lib/extension'
import { CREATE_TOKEN_URL } from '../../lib/links'
import { GhError, gh, reason } from '../review/github'

// Inside GitHub's page the token field would sit in an open shadow root that page scripts can read, so the token is typed
// on PR Sift's own options page and the review only shows the account.
const { tokenEntry = true } = defineProps<{ tokenEntry?: boolean }>()

const loaded = shallowRef(false)
const saved = shallowRef('')
const draft = shallowRef('')
const editing = shallowRef(false)
const visible = shallowRef(false)
const menuOpen = shallowRef(false)
const account = shallowRef<{ login: string; avatar?: string } | null>(null)
const problem = shallowRef('')
const rejected = shallowRef(false)
const checking = shallowRef(false)
/** Said to a screen reader only: on screen the account itself changes. */
const said = shallowRef('')
const field = useTemplateRef<HTMLInputElement>('field')

const state = computed(() => {
  if (!loaded.value || checking.value) return 'checking'
  if (!saved.value) return 'none'
  if (rejected.value) return 'rejected'
  return account.value ? 'connected' : 'unknown'
})
const showForm = computed(() => tokenEntry && (editing.value || state.value === 'none' || state.value === 'rejected'))

async function changeToken() {
  if (!tokenEntry) return openOptions('token')
  editing.value = true
  await nextTick()
  field.value?.focus()
}

/** The menu hands focus back to its button as it closes, which is gone by then: the token field is there instead. */
function afterMenu(event: Event) {
  if (editing.value) event.preventDefault()
}

function adopt(value: string | undefined) {
  saved.value = value ?? ''
  if (!editing.value) draft.value = ''
}

let check = 0

async function verify(token: string) {
  const current = ++check
  account.value = null
  problem.value = ''
  rejected.value = false
  checking.value = Boolean(token)
  if (!token) return
  try {
    const user = await gh<{ login: string; avatar_url?: string }>('/user')
    if (current === check) account.value = { login: user.login, avatar: avatarUrl(user.avatar_url) }
  } catch (e) {
    if (current !== check) return
    rejected.value = e instanceof GhError && e.status === 401
    problem.value = rejected.value ? '' : reason(e)
  } finally {
    if (current === check) checking.value = false
  }
}

function closeForm() {
  editing.value = false
  visible.value = false
  draft.value = ''
}

async function save() {
  // Saving empties the field through the storage listener, so the token is read once.
  const token = draft.value.trim()
  if (!token) return field.value?.focus()
  await storageSet({ token })
  saved.value = token
  closeForm()
  said.value = 'Token saved'
}

async function remove() {
  await storageRemove('token')
  saved.value = ''
  editing.value = false
  said.value = 'Token removed'
}

watch(saved, verify)
onScopeDispose(onStorageKey<string>('token', adopt))
onMounted(async () => {
  adopt(await storageGet<string>('token'))
  await nextTick()
  loaded.value = true
})
</script>

<template>
  <div class="set-card">
    <template v-if="!editing">
      <div v-if="state === 'checking'" class="set-row set-who" data-account="checking">
        <Skeleton class="set-bone" />
        <div class="set-lab"><Skeleton class="set-word" /></div>
      </div>
      <div v-else class="set-row set-who" :data-account="state">
        <Avatar v-if="state === 'connected'">
          <AvatarImage v-if="account?.avatar" :src="account.avatar" alt="" />
          <AvatarFallback class="text-xs uppercase">{{ account?.login.slice(0, 2) }}</AvatarFallback>
        </Avatar>
        <span v-else-if="state === 'none'" class="set-tile"><GithubMark /></span>
        <span v-else class="set-tile set-tile-bad"><CircleAlert /></span>
        <div class="set-lab">
          <span v-if="state === 'connected'">@{{ account?.login }}</span>
          <template v-else-if="state === 'none'">
            <span>Connect GitHub</span>
            <p>To approve, comment and merge.</p>
          </template>
          <span v-else-if="state === 'rejected'">Your token expired</span>
          <template v-else>
            <span>Could not check your token</span>
            <p>{{ problem }}</p>
          </template>
        </div>
        <DropdownMenu v-if="state === 'connected' || state === 'unknown'" v-model:open="menuOpen">
          <DropdownMenuTrigger as-child>
            <Button variant="outline" class="set-b">Manage <ChevronDown /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent v-if="menuOpen" align="end" class="set-menu" @close-auto-focus="afterMenu">
            <DropdownMenuItem class="set-item" @select="changeToken"><KeyRound /> Change token</DropdownMenuItem>
            <DropdownMenuItem class="set-item" @select="remove"><LogOut /> Disconnect</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button v-else-if="!tokenEntry" class="set-b set-ink" @click="openOptions('token')">
          <ExternalLink /> {{ state === 'none' ? 'Add a token' : 'Add a new one' }}
        </Button>
      </div>
    </template>

    <form v-if="showForm" class="set-token" @submit.prevent="save" @keydown.esc="closeForm">
      <label class="set-field">
        <KeyRound />
        <input
          id="settings-token"
          ref="field"
          v-model="draft"
          aria-label="Personal access token"
          :type="visible ? 'text' : 'password'"
          autocomplete="off"
          spellcheck="false"
          placeholder="ghp_…"
        />
        <button v-if="draft" type="button" class="set-eye" :aria-label="visible ? 'Hide token' : 'Show token'" @click="visible = !visible">
          <EyeOff v-if="visible" /><Eye v-else />
        </button>
      </label>
      <Button type="submit" class="set-b set-ink">Connect</Button>
      <Button v-if="editing" type="button" variant="ghost" class="set-b set-ghost" @click="closeForm">Cancel</Button>
      <Button as-child variant="outline" class="set-b">
        <a :href="CREATE_TOKEN_URL" target="_blank" rel="noopener noreferrer"><ExternalLink /> Create a token</a>
      </Button>
      <p>A classic token with the repo scope. It stays on this device.</p>
    </form>
    <span class="sr-only" role="status">{{ said }}</span>
  </div>
</template>
