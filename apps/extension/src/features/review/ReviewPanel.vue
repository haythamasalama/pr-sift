<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, provide, shallowRef, useTemplateRef, watch } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import {
  CheckCircle2,
  FolderTree,
  GitCommitHorizontal,
  Hourglass,
  KeyRound,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Search,
  WifiOff,
  X,
} from '@lucide/vue'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import LoadProblem from './LoadProblem.vue'
import ReviewSkeleton from './ReviewSkeleton.vue'
import { useFileFilter } from '../filters/useFileFilter'
import { diffModeKey } from '../diff/diffMode'
import { cardsExpandKey, type ExpandCommand } from '../tree/expandContext'
import { notesKey, useNotes } from '../notes/useNotes'
import { useConnection } from './useConnection'
import { isEmpty, usePullRequest } from './usePullRequest'
import { useResizable } from './useResizable'
import { useUpdateWatcher } from './useUpdateWatcher'
import { useViewed } from './useViewed'
import {
  buildTree,
  folderToHide,
  FOLDER_CHIP,
  folderChip,
  timeAgo,
  githubFileUrl,
  githubLineUrl,
  normalizeExtension,
  cleanSavedFilters,
  patternsFromView,
} from '@pr-sift/core'
import { pageViewer, tokenRejected, watchToken } from './github'
import { basePath, fetchFileBytes, fetchFileLines, fetchMergeBase } from './pull'
import { fetchCommits, loadCommitFiles, type CommitRange, type PrCommit } from './commits'
import { fetchConversation, type Conversation, type Thread } from './conversation'
import { POLL_DELAYS, pollState } from './mergeState'
import { prStatus, type StatusAction } from '@pr-sift/core'
import { deleteBranch, disableAutoMerge, fetchStatus, markReady, reopen, updateBranch, type StatusData } from './prStatus'
import StatusBar from './StatusBar.vue'
import { fileContextKey } from '../diff/fileContext'
import { postReviewComment } from '../notes/review'
import { DEFAULTS, getSettings, onSettingsChange, saveSetting, settingRef } from '../../lib/settings'
import {
  prKey,
  type DiffMode,
  type ExtChip,
  type MergeMethod,
  type PrFile,
  type PrRef,
  type ReviewEvent,
  type Settings,
} from '../../lib/types'
import FileList from '../diff/FileList.vue'
import FileTree from '../tree/FileTree.vue'
import FilterBar from '../filters/FilterBar.vue'
import NotesDialog from '../notes/NotesDialog.vue'
import PrPanel from './PrPanel.vue'
import PrSummary from './PrSummary.vue'
import ReviewActions from './ReviewActions.vue'
import SmartFiltersMenu from '../filters/SmartFiltersMenu.vue'
import Toolbar from './Toolbar.vue'
import SettingsSheet from '../settings/SettingsSheet.vue'
import GetStarted from '../start/GetStarted.vue'
import type { StepId } from '../start/startState'
import { useReviewSteps } from '../start/useReviewSteps'
import { settingsOpenerKey } from '../settings/useSettingsOpener'
import { openOptions } from '../../lib/extension'
import type { SettingsSectionId } from '../settings/sections'
import NoticeBar from '../../components/NoticeBar.vue'
import PushNotice, { type AfterRefresh, type IncomingPush } from './PushNotice.vue'
import { freshnessKey, type Freshness } from './freshness'
import { UPDATED_CHIP } from '../filters/useFileFilter'
import { REVIEWS_URL } from '../../lib/updates'
import AssistantNotice from '../assistant/AssistantNotice.vue'
import { useAssistant } from '../assistant/useAssistant'
import { coverPage } from '../../lib/coverPage'

const { pr, externalUpdate = false } = defineProps<{ pr: PrRef; externalUpdate?: boolean }>()
const emit = defineEmits<{ close: []; refreshed: [] }>()
let stopWatchingSettings = () => {}
let stopWatchingToken = () => {}
let uncoverPage = () => {}
onMounted(() => (uncoverPage = coverPage()))
onBeforeUnmount(() => {
  stopWatchingSettings()
  stopWatchingToken()
  uncoverPage()
})

const settings = shallowRef<Settings>(DEFAULTS)
const { files: prFiles, info, status, problem, headSha, outdated, load, lostConnection, hasUpdate, peek, refresh } = usePullRequest()

// Commits: pick one or a range to see only those changes. Viewed marks follow the pull request's own files.
const commitList = shallowRef<PrCommit[]>([])
const commitRange = shallowRef<CommitRange | null>(null)
const commitFiles = shallowRef<PrFile[] | null>(null)
const commitError = shallowRef('')
const files = computed<PrFile[]>(() => {
  if (!commitFiles.value) return prFiles.value
  const prHash = new Map(prFiles.value.map((f) => [f.filename, f.hash]))
  return commitFiles.value.map((f) => ({ ...f, hash: prHash.get(f.filename) ?? f.hash }))
})
async function loadCommitList() {
  commitList.value = await fetchCommits(pr).catch(() => [])
}
watch(commitRange, async (range) => {
  commitError.value = ''
  if (!range) return (commitFiles.value = null)
  try {
    const loaded = await loadCommitFiles(pr, commitList.value, range)
    if (commitRange.value === range) commitFiles.value = loaded
  } catch (e) {
    commitError.value = e instanceof Error ? e.message : String(e)
    commitFiles.value = null
  }
})
const commitBanner = computed(() => {
  const r = commitRange.value
  if (!r) return null
  const first = commitList.value[r.from]!
  const last = commitList.value[r.to]!
  return r.from === r.to
    ? { what: `commit ${last.short}`, detail: `${last.message} · ${r.to + 1} of ${commitList.value.length}` }
    : { what: `commits ${first.short}..${last.short}`, detail: `${r.to - r.from + 1} of ${commitList.value.length} commits` }
})
const { viewed, isViewed, isStale, setViewed, setMany, clearAll, undo, restore } = useViewed(computed(() => prKey(pr)))
// Files a refresh brought in during this visit. Files changed since you viewed them come from the viewed marks themselves.
const newFiles = shallowRef<ReadonlySet<string>>(new Set())
const changedFiles = shallowRef<ReadonlySet<string>>(new Set())
const freshness = computed(
  () =>
    (f: PrFile): Freshness =>
      isStale(f)
        ? 'updated'
        : isViewed(f)
          ? null
          : newFiles.value.has(f.filename)
            ? 'new'
            : changedFiles.value.has(f.filename)
              ? 'changed'
              : null,
)
provide(freshnessKey, freshness)
const isUpdated = computed(() => (f: PrFile) => freshness.value(f) !== null)
const notesStore = useNotes(computed(() => prKey(pr)))
const filter = useFileFilter(
  files,
  settings,
  isViewed,
  computed(() => {
    const counts = new Map<string, number>()
    for (const n of notesStore.notes.value) if (!n.resolved) counts.set(n.file, (counts.get(n.file) ?? 0) + 1)
    return counts
  }),
  isUpdated,
)
const tree = computed(() => buildTree(filter.pool.value))
const notesOpen = shallowRef(false)
const list = useTemplateRef<InstanceType<typeof FileList>>('list')
const main = useTemplateRef<HTMLElement>('main')

const diffMode = settingRef(settings, 'diffView')
const compact = useMediaQuery('(max-width: 900px)')
const narrow = useMediaQuery('(max-width: 760px)')
const sidebarOpen = shallowRef(false)
provide(
  diffModeKey,
  computed<DiffMode>(() => (narrow.value ? 'unified' : diffMode.value)),
)

const sidebarSize = useResizable(DEFAULTS.sidebarWidth, 220, 760, (width) => saveSetting('sidebarWidth', width))
// On wide screens the sidebar folds into a thin rail of icons; on small ones it is a drawer that closes instead.
const RAIL = 44
const collapsed = shallowRef(false)
const searchInput = useTemplateRef<InstanceType<typeof Input>>('searchInput')
const sidebarWidth = computed(() => (collapsed.value ? RAIL : sidebarSize.width.value))
function hideSidebar() {
  if (compact.value) {
    sidebarOpen.value = false
    return
  }
  collapsed.value = true
  void saveSetting('sidebarCollapsed', true)
}
async function showSidebar(tab?: 'tree' | 'search') {
  collapsed.value = false
  void saveSetting('sidebarCollapsed', false)
  if (tab === 'search') {
    await nextTick()
    ;(searchInput.value?.$el as HTMLInputElement | undefined)?.focus()
  }
}

const cardsExpand = shallowRef<ExpandCommand>({ open: true, n: 0 })
provide(cardsExpandKey, cardsExpand)

const tokenAvailable = shallowRef(false)
const showResolved = settingRef(settings, 'showResolved')
const panel = shallowRef<'description' | 'conversation' | null>(null)
const conversation = shallowRef<Conversation | null>(null)
const conversationUrl = `https://github.com/${pr.owner}/${pr.repo}/pull/${pr.number}`
const actionNote = shallowRef('')

let conversationAt = 0
let detailsMissed = false

const CONVERSATION_RETRIES = [3000, 10_000, 30_000]
let conversationRetry = 0
let conversationTimer = 0

// A failed reload keeps what was already shown: dropping it would hide the conflicts and who you are, so Approve would
// turn on for your own pull request. It tries again a few times before giving up.
async function loadConversation() {
  if (!tokenAvailable.value) return
  conversationAt = Date.now()
  window.clearTimeout(conversationTimer)
  try {
    conversation.value = await fetchConversation(pr)
    conversationRetry = 0
    statusPoll.kick()
  } catch {
    const delay = CONVERSATION_RETRIES[conversationRetry++]
    if (delay !== undefined) conversationTimer = window.setTimeout(() => void loadConversation(), delay)
  }
}

// GitHub moves a pull request between states by itself (checks finish, a review lands, the base moves on and brings
// conflicts), so its state is asked for again, quickly after a change and then once a minute while the tab is open.
const statusData = shallowRef<StatusData | null>(null)
const statusPoll = pollState({
  fetch: () => fetchStatus(pr),
  onState: (data: StatusData) => {
    const before = statusData.value
    statusData.value = data
    if (info.value && data.state && data.state !== info.value.state) info.value = { ...info.value, state: data.state }
    // A new merge state usually comes with a new review, so the conversation follows.
    if (before && (before.mergeableState !== data.mergeableState || before.state !== data.state)) void loadConversation()
  },
  delays: [...POLL_DELAYS, 60_000],
  maxPolls: Number.POSITIVE_INFINITY,
})

// Comments, commits and the merge state asked for without a connection came back empty, so they are read again.
function readDetails() {
  if (!tokenAvailable.value) return
  void statusPoll.now()
  void loadConversation()
  if (!commitList.value.length) void loadCommitList()
}
const { online, slow } = useConnection({
  status,
  problem,
  load: (options) => load(pr, options),
  lostConnection,
  onBack: readDetails,
})
watch(status, (now) => {
  if (now === 'error') detailsMissed = true
  if (now !== 'ready' || !detailsMissed) return
  detailsMissed = false
  readDetails()
})

const viewerLogin = computed(() => conversation.value?.viewer ?? pageViewer())
const mergeStatus = computed(() => {
  const data = statusData.value
  if (!tokenAvailable.value || !data) return null
  const author = info.value?.author?.toLowerCase()
  return prStatus({
    ...data,
    state: data.state ?? info.value?.state,
    base: info.value?.base,
    approvals: conversation.value?.reviews.approvals ?? 0,
    changesRequested: conversation.value?.reviews.changesRequested ?? 0,
    isAuthor: !!author && viewerLogin.value?.toLowerCase() === author,
  })
})

async function onStatusAction(action: StatusAction, done: (error?: string) => void) {
  const data = statusData.value
  const result =
    action === 'update-branch'
      ? await updateBranch(pr, data?.headSha ?? headSha.value)
      : action === 'reopen'
        ? await reopen(pr)
        : action === 'delete-branch' && data?.headRef
          ? await deleteBranch(pr, data.headRef)
          : action === 'ready-for-review' && data?.nodeId
            ? await markReady(data.nodeId)
            : action === 'disable-auto-merge' && data?.nodeId
              ? await disableAutoMerge(data.nodeId)
              : { ok: false as const, message: 'GitHub did not give PR Sift what this needs. Try it on GitHub.' }
  done(result.ok ? undefined : result.message)
  if (result.ok) await statusPoll.now()
}

// An approval sent from GitHub, another tab or the desktop app shows once you come back to this tab.
const CONVERSATION_FRESH = 15_000
function reloadConversationOnReturn() {
  if (document.visibilityState !== 'visible' || Date.now() - conversationAt < CONVERSATION_FRESH) return
  void loadConversation()
}

function announce(text: string) {
  actionNote.value = text
  setTimeout(() => (actionNote.value = ''), 10_000)
}

const mergeMethod = computed<MergeMethod>({
  get: () => settings.value.mergeMethod,
  set: (value) => {
    settings.value = { ...settings.value, mergeMethod: value }
    void saveSetting('mergeMethod', value)
  },
})

const REVIEWED: Record<ReviewEvent, string> = {
  APPROVE: 'You approved this pull request.',
  REQUEST_CHANGES: 'You requested changes.',
  COMMENT: 'Your review comment is on GitHub.',
}

function onReviewed(event: ReviewEvent) {
  announce(REVIEWED[event])
  void loadConversation()
}

async function goToThread(thread: Thread) {
  await goToFile(thread.path)
  setTimeout(() => main.value?.querySelector(`[data-thread="${thread.id}"]`)?.scrollIntoView({ block: 'center' }), 250)
}

function onMerged(sha: string) {
  if (info.value) info.value = { ...info.value, state: 'merged' }
  announce(`Merged${info.value?.base ? ` into ${info.value.base}` : ''} as ${sha.slice(0, 7)}.`)
}

const isFolderChip = (chip: ExtChip) => chip.ext.startsWith(FOLDER_CHIP)
useReviewSteps({
  type: () => filter.chips.value.some((chip) => chip.state && !isFolderChip(chip)),
  folder: () => filter.chips.value.some((chip) => chip.state === 'exclude' && isFolderChip(chip)),
  note: () => notesStore.notes.value.length > 0,
})

/** A first step is tried on files, so the ones a filter or Hide viewed took away come back before it starts. */
async function prepareStep(step: StepId): Promise<string | undefined> {
  if (step === 'folder') {
    if (compact.value) sidebarOpen.value = true
    else if (collapsed.value) await showSidebar('tree')
  }
  const ready = () => {
    if (step === 'folder') return filter.scopes.value.length === 0 && folderToHide(tree.value) !== undefined
    return step === 'type' || filter.inScope.value.length > 0
  }
  // The mildest first. What is always hidden comes back last, and only until the page is loaded again.
  if (!ready()) await filter.resetFilters({ keepHidden: true })
  if (!ready()) filter.reviewMode.value = false
  if (!ready()) await filter.resetFilters({ persist: false })
  await nextTick()
  return step === 'folder' ? folderToHide(tree.value) : undefined
}

const settingsOpen = shallowRef(false)
const settingsSection = shallowRef<SettingsSectionId | undefined>()
provide(settingsOpenerKey, (section) => {
  // The token is typed on PR Sift's own page, never inside GitHub's.
  if (section === 'token') return openOptions('token')
  settingsSection.value = section
  settingsOpen.value = true
})

const viewPatterns = computed(() =>
  patternsFromView(
    filter.chips.value.filter((c) => c.state === 'include' && c.ext.startsWith('.')).map((c) => c.ext),
    filter.scopes.value.filter((k) => k.startsWith('path:')).map((k) => k.slice(5)),
  ),
)

async function saveView(name: string) {
  const others = settings.value.presets.filter((p) => p.name.trim().toLowerCase() !== name.toLowerCase())
  const presets = cleanSavedFilters([...others, { name, include: viewPatterns.value }])
  settings.value = { ...settings.value, presets }
  await saveSetting('presets', presets)
  announce(`Saved “${name}” as a filter in the top bar.`)
}

provide(notesKey, {
  notes: notesStore.notes,
  canPost: tokenAvailable,
  showResolved,
  post: async (note) => {
    await notesStore.markPosted(note.id, await postReviewComment(pr, note))
  },
  add: notesStore.add,
  update: notesStore.update,
  remove: notesStore.remove,
  openOnGithub: async (note) => {
    window.open(await githubLineUrl(pr, note), '_blank', 'noopener')
  },
})

let mergeBaseOf: { head: string; sha: Promise<string> } | null = null
/** Without a token only the base branch's name is known. Once merged, that branch already has the new files. */
async function mergeBase(): Promise<string> {
  if (!tokenAvailable.value) {
    if (!info.value?.base || info.value.state === 'merged') throw new Error('The version before needs a GitHub token.')
    return info.value.base
  }
  if (mergeBaseOf?.head !== headSha.value) mergeBaseOf = { head: headSha.value, sha: fetchMergeBase(pr) }
  const asked = mergeBaseOf
  asked.sha.catch(() => mergeBaseOf === asked && (mergeBaseOf = null))
  return asked.sha
}

const fileLines = new Map<string, Promise<string[]>>()
provide(fileContextKey, {
  canExpand: computed(() => headSha.value !== ''),
  loadLines: (filename) => {
    const key = `${headSha.value}:${filename}`
    let pending = fileLines.get(key)
    if (!pending) {
      pending = fetchFileLines(pr, headSha.value, filename)
      pending.catch(() => fileLines.delete(key))
      fileLines.set(key, pending)
    }
    return pending
  },
  loadImage: async (file, side) => {
    const range = commitRange.value
    if (side === 'after') return fetchFileBytes(pr, range ? commitList.value[range.to]!.sha : headSha.value, file.filename)
    const parent = range?.from ? commitList.value[range.from - 1]!.sha : await mergeBase()
    return fetchFileBytes(pr, parent, file.previous ?? file.filename)
  },
  githubUrl: (filename) => githubFileUrl(pr, filename),
  comments: computed(() => conversation.value?.byFile ?? new Map<string, number>()),
  threads: computed(() => conversation.value?.threads ?? new Map<string, Thread[]>()),
})

const updates = useUpdateWatcher(() => hasUpdate(pr))
watch(outdated, (value) => {
  if (value) updates.available.value = true
})
const refreshing = shallowRef(false)
const refreshNote = shallowRef('')
const pushWaiting = updates.available
// GitHub's own Refresh button also shows for a comment or a label, so it only makes the review look for itself.
watch(
  () => externalUpdate,
  async (asked) => {
    if (!asked) return
    void loadConversation()
    await updates.check()
    if (!pushWaiting.value) emit('refreshed')
  },
  { immediate: true },
)
// A push that changed no file raises no notice, so the commits follow it by themselves.
watch(headSha, (_, before) => {
  if (before && tokenAvailable.value && !commitRange.value) void loadCommitList()
})
const incoming = shallowRef<IncomingPush | null>(null)
const afterRefresh = shallowRef<AfterRefresh | null>(null)

// Say what the push holds before the refresh: new commits (when the commit list can be read) and the files it changes.
watch(
  pushWaiting,
  async (waiting) => {
    if (!waiting) return (incoming.value = null)
    // A push can clear conflicts or bring new ones, so the merge state is asked again from the quick end.
    statusPoll.kick()
    incoming.value = { pending: true }
    const known = headSha.value
    const [summary, commits] = await Promise.all([
      peek(pr),
      tokenAvailable.value ? fetchCommits(pr).catch(() => [] as PrCommit[]) : Promise.resolve([] as PrCommit[]),
    ])
    if (!pushWaiting.value) return
    const at = commits.findIndex((c) => c.sha === known)
    const fresh = at >= 0 ? commits.slice(at + 1) : []
    const last = fresh.at(-1)
    incoming.value = {
      commits: fresh.length || undefined,
      author: last?.author,
      when: last?.date ? timeAgo(last.date) : undefined,
      files: summary
        ? {
            changed: summary.changed,
            added: summary.added,
            removed: summary.removed,
            viewedChanged: summary.changedNames.filter((name) => viewed.value[name] !== undefined).length,
          }
        : undefined,
    }
  },
  { immediate: true },
)

async function doRefresh() {
  if (refreshing.value) return
  refreshing.value = true
  const summary = await refresh(pr)
  refreshing.value = false
  updates.dismiss()
  emit('refreshed')
  void loadConversation()
  if (!summary) {
    refreshNote.value = 'Could not refresh the pull request.'
    setTimeout(() => (refreshNote.value = ''), 10_000)
    return
  }
  // Labels describe the latest push only, so older pushes stop marking files.
  newFiles.value = new Set(summary.addedNames)
  changedFiles.value = new Set(summary.changedNames)
  if (isEmpty(summary)) return (afterRefresh.value = null)
  afterRefresh.value = {
    updated: prFiles.value.filter(isStale).length,
    modified: summary.changedNames.filter((name) => viewed.value[name] === undefined).length,
    added: summary.added,
    removed: summary.removed,
  }
}

const onlyUpdated = computed(() => filter.chips.value.some((c) => c.ext === UPDATED_CHIP && c.state === 'include'))
const toggleOnlyUpdated = () => filter.toggleChip(UPDATED_CHIP)

// Jump to the next updated or new file after the last one jumped to, wrapping round.
let lastUpdated = ''
async function nextUpdated() {
  const order = filter.inScope.value.length ? filter.inScope.value : files.value
  const updated = order.filter((f) => isUpdated.value(f))
  if (!updated.length) return
  const at = updated.findIndex((f) => f.filename === lastUpdated)
  lastUpdated = updated[(at + 1) % updated.length]!.filename
  await goToFile(lastUpdated)
}

function dismissAfterRefresh() {
  afterRefresh.value = null
  if (onlyUpdated.value) void toggleOnlyUpdated()
}

// R refreshes while a push is waiting; U moves through the updated files. Read by the key's place, so any layout works.
function onPushKey(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.repeat) return
  if (isEditable(e.composedPath()[0]) || notesOpen.value) return
  if (e.code === 'KeyR' && pushWaiting.value) {
    e.preventDefault()
    void doRefresh()
  } else if (e.code === 'KeyU' && filter.chips.value.some((c) => c.ext === UPDATED_CHIP)) {
    e.preventDefault()
    void nextUpdated()
  }
}

const allReviewed = computed(() => filter.inScope.value.length === 0 && filter.viewedInView.value.length > 0)

function setReviewMode(value: boolean) {
  filter.reviewMode.value = value
  return saveSetting('reviewMode', value)
}

async function goToFile(name: string) {
  const shown = () => filter.inScope.value.some((f) => f.filename === name)
  if (!shown()) {
    await filter.resetFilters({ persist: false })
    if (!shown()) {
      filter.reviewMode.value = false
      filter.showHidden.value = true
    }
    await nextTick()
  }
  await nextTick()
  await list.value?.scrollTo(name)
}

const reviewActions = useTemplateRef('actions')
const assistant = useAssistant({
  enabled: computed(() => settings.value.assistantAccess),
  pr,
  ready: computed(() => status.value === 'ready'),
  files: prFiles,
  info,
  headSha,
  pushWaiting,
  notes: notesStore.notes,
  viewed,
  isViewed,
  isStale,
  setMany,
  restore,
  addNote: notesStore.add,
  onlyFiles: filter.onlyFiles,
  openMerge: (withoutAi) => reviewActions.value?.openMerge(withoutAi) ?? 'The review has not loaded yet',
  goToFile,
})

function jumpToFolder(path: string) {
  if (path) list.value?.scrollToFolder(path)
  else main.value?.scrollTo({ top: 0 })
}

function selectFolder(path: string) {
  filter.setScopes(path ? ['path:' + path] : [])
}

function hideFolder(path: string) {
  const selected = filter.selectedFolder.value
  if (selected === path || selected.startsWith(path + '/')) filter.setScopes([])
  return filter.toggleChip(folderChip(path), true)
}

function toggleFolder(path: string, value: boolean) {
  const inside = filter.pool.value.filter((f) => !path || f.filename.startsWith(path + '/'))
  return setMany(inside, value)
}

async function setCustomExtensions(next: string[]) {
  settings.value = { ...settings.value, customExtensions: next }
  await saveSetting('customExtensions', next)
}

function addExtension(raw: string) {
  const ext = normalizeExtension(raw)
  if (ext && !settings.value.customExtensions.includes(ext)) return setCustomExtensions([...settings.value.customExtensions, ext])
}

function isEditable(target: EventTarget | undefined) {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
}

// Cmd/Ctrl+Z whatever the keyboard language: a Latin layout is read by letter, any other (Arabic, Hebrew…) by the key's place.
const isUndoLetter = (e: KeyboardEvent) => (/^[a-z]$/i.test(e.key) ? e.key.toLowerCase() === 'z' : e.code === 'KeyZ')

async function onUndoKey(e: KeyboardEvent) {
  if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || !isUndoLetter(e)) return
  if (isEditable(e.composedPath()[0]) || notesOpen.value) return
  const restored = undo()
  if (!restored) return
  e.preventDefault()
  if (restored.length !== 1) return
  await nextTick()
  if (filter.inScope.value.some((f) => f.filename === restored[0])) await list.value?.scrollTo(restored[0]!)
}

onMounted(() => {
  window.addEventListener('keydown', onUndoKey, true)
  window.addEventListener('keydown', onPushKey)
  window.addEventListener('focus', reloadConversationOnReturn)
  document.addEventListener('visibilitychange', reloadConversationOnReturn)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onUndoKey, true)
  window.removeEventListener('keydown', onPushKey)
  window.removeEventListener('focus', reloadConversationOnReturn)
  document.removeEventListener('visibilitychange', reloadConversationOnReturn)
  statusPoll.stop()
  window.clearTimeout(conversationTimer)
})

const removeExtension = (ext: string) => setCustomExtensions(settings.value.customExtensions.filter((e) => e !== ext))

onMounted(async () => {
  stopWatchingSettings = onSettingsChange((next) => (settings.value = next))
  settings.value = await getSettings()
  stopWatchingToken = watchToken((present) => {
    tokenAvailable.value = present
    if (present) {
      readDetails()
      // A new token may be what the review was waiting for.
      if (status.value === 'error') void load(pr)
    } else {
      conversation.value = null
      commitList.value = []
    }
  })
  filter.loadHiddenTypes(settings.value.hiddenTypes)
  filter.reviewMode.value = settings.value.reviewMode
  sidebarSize.set(settings.value.sidebarWidth)
  collapsed.value = settings.value.sidebarCollapsed
  await load(pr)
  emit('refreshed')
})

watch(
  () => settings.value.reviewMode,
  (value) => (filter.reviewMode.value = value),
)
</script>

<template>
  <div class="fixed inset-0 z-40 flex flex-col bg-background text-foreground">
    <Toolbar
      :title="info ? `#${pr.number} ${info.title}` : `#${pr.number}`"
      :done="filter.progress.value.done"
      :total="filter.progress.value.total"
      :overall="filter.overallProgress.value"
      :note-count="notesStore.notes.value.filter((n) => !n.resolved).length"
      :compact="compact"
      :loading="status === 'loading'"
      :failed="status === 'error'"
      @toggle-sidebar="sidebarOpen = !sidebarOpen"
      @open-notes="notesOpen = true"
      @close="emit('close')"
    >
      <template #lead><slot name="lead" /></template>
      <template #meta>
        <PrSummary
          v-if="status === 'ready'"
          v-model:panel="panel"
          v-model:range="commitRange"
          :pr="pr"
          :info="info"
          :conversation="conversation"
          :commit-list="commitList"
          :status="mergeStatus"
        />
        <div v-else-if="status === 'loading'" class="flex h-4 items-center gap-2">
          <Skeleton class="h-2.5 w-14" /><Skeleton class="h-2.5 w-56" /><Skeleton class="h-2.5 w-16" />
        </div>
      </template>
      <template #actions>
        <ReviewActions
          v-if="status === 'ready'"
          ref="actions"
          v-model:method="mergeMethod"
          :pr="pr"
          :info="info"
          :head-sha="headSha"
          :can-act="tokenAvailable"
          :conversation="conversation"
          :status="mergeStatus"
          @reviewed="onReviewed"
          @merged="onMerged"
        />
        <div v-else-if="status === 'loading'" class="flex items-center gap-2">
          <Skeleton class="h-7 w-24" />
          <Skeleton class="h-7 w-20" />
        </div>
      </template>
    </Toolbar>

    <StatusBar
      v-if="status === 'ready' && mergeStatus?.bar"
      :bar="mergeStatus.bar"
      :pr="pr"
      :can-act="tokenAvailable"
      @act="onStatusAction"
    />

    <PrPanel
      v-if="panel && status === 'ready'"
      :tab="panel"
      :html="info?.descriptionHtml"
      :url="conversationUrl"
      :conversation="conversation"
      @update:tab="panel = $event"
      @close="panel = null"
      @jump="goToThread"
    />

    <FilterBar
      v-if="status === 'ready'"
      v-model:show-hidden="filter.showHidden.value"
      v-model:diff-mode="diffMode"
      :split-disabled="narrow"
      :review-mode="filter.reviewMode.value"
      :hidden-count="filter.hiddenCount.value"
      :filters-active="filter.filtersActive.value"
      :chips="filter.chips.value"
      :presets="settings.presets"
      :active-preset="filter.activePreset.value?.name ?? ''"
      :hidden-presets="filter.hiddenPresets.value"
      :view-patterns="viewPatterns"
      :listed-count="filter.inScope.value.length"
      :viewed-in-view="filter.viewedInView.value"
      :quick="filter.smart.value.categories"
      :quick-selected="filter.scopes.value"
      @update:review-mode="setReviewMode"
      @toggle-extension="filter.toggleChip"
      @reset-filters="filter.resetFilters"
      @add-extension="addExtension"
      @remove-extension="removeExtension"
      @mark-listed="setMany(filter.inScope.value, true)"
      @unmark-viewed="setMany(filter.viewedInView.value, false)"
      @unmark-file="(file) => setViewed(file, false)"
      @clear-all="clearAll"
      @save-view="saveView"
      @select-preset="filter.togglePreset"
      @hide-preset="filter.hidePreset"
      @expand-files="(open) => (cardsExpand = { open, n: cardsExpand.n + 1 })"
      @toggle-quick="filter.toggleScope"
    />

    <PushNotice
      :incoming="pushWaiting ? (incoming ?? {}) : null"
      :after="afterRefresh"
      :refreshing="refreshing"
      :only-updated="onlyUpdated"
      @refresh="doRefresh"
      @show-only="toggleOnlyUpdated"
      @next="nextUpdated"
      @dismiss="dismissAfterRefresh"
    />
    <AssistantNotice
      v-if="status === 'ready' && assistant.result.value"
      :result="assistant.result.value"
      :showing="assistant.showing.value"
      @toggle-only="assistant.toggleOnly"
      @undo="assistant.undo"
      @dismiss="assistant.dismiss"
    />
    <NoticeBar v-if="refreshNote">
      <template #icon><RefreshCw class="text-attention" /></template>
      {{ refreshNote }}
    </NoticeBar>

    <NoticeBar v-if="actionNote">
      <template #icon><CheckCircle2 class="text-success" /></template>
      {{ actionNote }}
    </NoticeBar>

    <NoticeBar v-if="!online && status === 'ready'" title="No internet connection">
      <template #icon><WifiOff class="text-attention" /></template>
      You can keep reading. Reviews, merging and new changes wait until you are back online.
    </NoticeBar>
    <NoticeBar v-else-if="tokenRejected && status === 'ready'" title="Your GitHub token stopped working.">
      <template #icon><KeyRound class="text-destructive" /></template>
      You can keep reading. Approve, comments and merge need a new one.
      <template #actions><Button size="sm" @click="openOptions('token')">Update token</Button></template>
    </NoticeBar>
    <NoticeBar v-else-if="slow" title="Slow connection">
      <template #icon><Hourglass class="text-attention" /></template>
      GitHub is taking longer than usual to answer.
    </NoticeBar>

    <ReviewSkeleton v-if="status === 'loading'" :compact="compact" :sidebar-width="sidebarWidth" />

    <LoadProblem
      v-else-if="status === 'error' && problem"
      :problem="problem"
      :owner="pr.owner"
      :repo="pr.repo"
      :url="`https://github.com${basePath(pr)}`"
      @retry="load(pr)"
    />

    <div
      v-else
      class="relative grid min-h-0 flex-1"
      :class="sidebarSize.dragging.value ? 'select-none' : ''"
      :style="{ gridTemplateColumns: compact ? '1fr' : `${sidebarWidth}px 1fr` }"
    >
      <div v-if="compact && sidebarOpen" class="absolute inset-0 z-20 bg-black/40" @click="sidebarOpen = false" />
      <aside
        v-show="!compact || sidebarOpen"
        class="flex min-h-0 flex-col border-r bg-sidebar"
        :class="compact ? 'absolute inset-y-0 left-0 z-30 w-[min(22rem,88vw)] shadow-xl' : 'relative'"
      >
        <div
          v-if="!compact && !collapsed"
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize sidebar"
          title="Drag to resize · double-click to reset"
          class="group/resize absolute inset-y-0 -right-1 z-20 w-2 cursor-col-resize transition-colors hover:bg-emphasis/25"
          :class="sidebarSize.dragging.value ? 'bg-emphasis/35' : ''"
          @pointerdown.prevent="sidebarSize.start"
          @dblclick="sidebarSize.set(DEFAULTS.sidebarWidth)"
        >
          <span
            class="absolute top-1/2 left-1/2 h-8 w-1 -translate-1/2 rounded-full bg-muted-foreground/50 transition-colors group-hover/resize:bg-emphasis"
          />
        </div>
        <nav v-if="!compact && collapsed" class="flex flex-col items-center gap-1 py-2" aria-label="Sidebar">
          <Button
            variant="ghost"
            size="icon"
            class="size-8 text-muted-foreground hover:text-foreground"
            title="Show sidebar"
            aria-label="Show sidebar"
            @click="showSidebar()"
          >
            <PanelLeftOpen />
          </Button>
          <span class="my-1 h-px w-5 bg-border" />
          <Button
            variant="ghost"
            size="icon"
            class="size-8 text-muted-foreground hover:text-foreground"
            title="Search files"
            aria-label="Search files"
            @click="showSidebar('search')"
          >
            <Search />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            class="relative size-8 text-muted-foreground hover:text-foreground"
            :title="filter.selectedFolder.value ? `Tree · ${filter.selectedFolder.value}` : 'Tree'"
            aria-label="Show the file tree"
            @click="showSidebar('tree')"
          >
            <FolderTree />
            <span v-if="filter.selectedFolder.value" class="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-foreground" />
          </Button>
        </nav>
        <template v-else>
          <div class="flex items-center gap-1.5 border-b px-3.5 py-2.5">
            <div class="relative flex flex-1 items-center">
              <Search class="pointer-events-none absolute left-2 size-3.5 text-muted-foreground" />
              <Input
                ref="searchInput"
                v-model="filter.query.value"
                placeholder="Search files"
                aria-label="Search files"
                class="h-7 rounded-md bg-background pr-7 pl-7 text-xs shadow-none md:text-xs dark:bg-background"
              />
              <Button
                v-if="filter.query.value"
                variant="ghost"
                size="icon-xs"
                class="absolute right-0.5"
                aria-label="Clear search"
                @click="filter.query.value = ''"
              >
                <X />
              </Button>
            </div>
            <SmartFiltersMenu
              :smart="filter.smart.value"
              :selected="filter.scopes.value"
              @toggle="filter.toggleScope"
              @clear="filter.setScopes([])"
            />
            <Button
              variant="ghost"
              size="icon-sm"
              class="-mr-1 size-7 shrink-0 text-muted-foreground hover:text-foreground"
              title="Hide sidebar"
              aria-label="Hide sidebar"
              @click="hideSidebar"
            >
              <PanelLeftClose />
            </Button>
          </div>
          <div class="min-h-0 flex-1 overflow-auto">
            <FileTree
              :tree="tree"
              :search="filter.query.value"
              :selected="filter.selectedFolder.value"
              :is-viewed="isViewed"
              :indent="settings.treeIndent"
              :guides="settings.treeGuides"
              @select-folder="selectFolder"
              @jump-folder="
                (path) => {
                  jumpToFolder(path)
                  sidebarOpen = false
                }
              "
              @select-file="
                (name) => {
                  goToFile(name)
                  sidebarOpen = false
                }
              "
              @toggle-viewed="toggleFolder"
              @toggle-file="setViewed"
              @hide-folder="hideFolder"
            />
          </div>
        </template>
        <div
          v-if="!(collapsed && !compact)"
          class="flex items-center gap-1.5 border-t px-3.5 py-2 text-[11px] text-muted-foreground tabular-nums"
          :title="`${filter.progress.value.done} of ${filter.progress.value.total} files viewed`"
        >
          <span class="relative h-1 flex-1 overflow-hidden rounded-full bg-border">
            <span
              class="absolute inset-y-0 left-0 bg-emphasis transition-[width]"
              :style="{ width: `${filter.progress.value.total ? (100 * filter.progress.value.done) / filter.progress.value.total : 0}%` }"
            />
          </span>
          {{ filter.progress.value.done }} of {{ filter.progress.value.total }} viewed
        </div>
      </aside>
      <main ref="main" class="min-h-0 overflow-auto px-4 pb-4">
        <!-- Keeps a clean gap above a stuck file header, so code never shows above it. -->
        <div aria-hidden="true" class="sticky top-0 z-20 -mx-4 h-3 bg-background" />
        <Empty v-if="allReviewed" class="mx-auto mt-16 max-w-sm border-0">
          <EmptyHeader>
            <EmptyMedia variant="icon"><CheckCircle2 class="text-success" /></EmptyMedia>
            <EmptyTitle class="text-sm">Everything in this view is reviewed</EmptyTitle>
            <EmptyDescription>Nothing left to review here.</EmptyDescription>
          </EmptyHeader>
          <Button variant="outline" @click="filter.reviewMode.value = false"
            >Show the {{ filter.viewedInView.value.length }} viewed files</Button
          >
          <Button as-child variant="link" size="sm" class="h-auto whitespace-normal text-muted-foreground">
            <a :href="REVIEWS_URL" target="_blank" rel="noopener noreferrer">Enjoying PR Sift? Rate it on the Chrome Web Store</a>
          </Button>
        </Empty>
        <Empty v-else-if="filter.inScope.value.length === 0 && filter.filtersActive.value" class="mx-auto mt-16 max-w-sm border-0">
          <EmptyHeader>
            <EmptyTitle class="text-sm">No files match these filters</EmptyTitle>
            <EmptyDescription>Nothing in this pull request fits the current type, folder or search filters.</EmptyDescription>
          </EmptyHeader>
          <Button variant="outline" @click="filter.resetFilters">Reset filters</Button>
        </Empty>
        <div v-else class="pt-4">
          <div v-if="commitBanner" class="mb-3 flex items-center gap-2 rounded-md border bg-muted px-3 py-1.5 text-xs" role="status">
            <GitCommitHorizontal class="size-3.5 shrink-0 text-muted-foreground" />
            <span class="shrink-0"
              >Showing <span class="font-mono font-medium">{{ commitBanner.what }}</span></span
            >
            <span class="min-w-0 truncate text-muted-foreground">{{ commitError || commitBanner.detail }}</span>
            <Button variant="ghost" size="xs" class="ml-auto h-6 shrink-0 text-xs" @click="commitRange = null"><X /> All changes</Button>
          </div>
          <FileList ref="list" :files="filter.inScope.value" :viewed="viewed" @set-viewed="setViewed" />
        </div>
      </main>
    </div>

    <GetStarted v-if="status === 'ready'" :prepare="prepareStep" />

    <SettingsSheet v-model:open="settingsOpen" :section="settingsSection" :files="files" />

    <NotesDialog
      v-if="notesOpen"
      v-model:show-resolved="showResolved"
      :pr="pr"
      :title="info?.title ?? ''"
      :notes="notesStore.notes.value"
      :files="files"
      @close="notesOpen = false"
      @remove="notesStore.remove"
      @update="notesStore.update"
      @clear="notesStore.clear"
      @jump="
        (file) => {
          notesOpen = false
          goToFile(file)
        }
      "
    />
  </div>
</template>
