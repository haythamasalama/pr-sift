import { computed, shallowRef } from 'vue'
import { DEFAULTS, getSettings, onSettingsChange, saveSetting } from '../../lib/settings'
import { installFonts } from '../../lib/fonts'
import type { FileIcons, Settings, TabPlace, ThemeMode, ThemeStyle } from '../../lib/types'

interface ThemeOption {
  value: ThemeStyle
  label: string
  hint: string
}

export const THEME_STYLES: ThemeOption[] = [
  { value: 'prsift', label: 'PR Sift', hint: 'Like the PR Sift website: black and white, IBM Plex and thin lines' },
  { value: 'github', label: 'GitHub', hint: 'Like github.com: GitHub blue and the system font' },
  { value: 'minimal', label: 'Minimal', hint: 'Neutral ink and soft corners' },
  { value: 'mono', label: 'Mono', hint: 'Square corners and a monospace font' },
  { value: 'soft', label: 'Soft', hint: 'Lavender, violet ink and round corners' },
  // Soft in other colours, named after the editor themes they come from.
  { value: 'catppuccin', label: 'Catppuccin', hint: 'Soft, in lilac and mauve' },
  { value: 'rose-pine', label: 'Rosé Pine', hint: 'Soft, in rose and warm cream' },
  { value: 'tokyo-night', label: 'Tokyo Night', hint: 'Soft, in night blue' },
  { value: 'nord', label: 'Nord', hint: 'Soft, in ice blue' },
  { value: 'everforest', label: 'Everforest', hint: 'Soft, in moss green' },
  { value: 'gruvbox', label: 'Gruvbox', hint: 'Soft, in burnt orange and yellowed paper' },
  { value: 'solarized', label: 'Solarized', hint: 'Soft, in blue and cream' },
]

// Names used by earlier test builds, mapped to the theme that replaced them.
const RENAMED: Record<string, ThemeStyle> = {
  shadcn: 'minimal',
  vega: 'minimal',
  nova: 'minimal',
  mira: 'minimal',
  maia: 'soft',
  lyra: 'mono',
}
// A test build had whole themes in these colours too. What was picked there keeps its code colours.
const WAS_THEME = ['pierre', 'vitesse']

// Only code colours change with these. The interface around the code keeps the theme's own quiet greys.
export const CODE_THEMES = [
  { value: 'github', label: 'GitHub' },
  { value: 'ayu', label: 'Ayu' },
  { value: 'catppuccin', label: 'Catppuccin' },
  { value: 'gruvbox', label: 'Gruvbox' },
  { value: 'material', label: 'Material' },
  { value: 'night-owl', label: 'Night Owl' },
  { value: 'nord', label: 'Nord' },
  { value: 'one', label: 'One' },
  { value: 'pierre', label: 'Pierre' },
  { value: 'rose-pine', label: 'Rosé Pine' },
  { value: 'solarized', label: 'Solarized' },
  { value: 'tokyo-night', label: 'Tokyo Night' },
  { value: 'vitesse', label: 'Vitesse' },
  { value: 'vscode', label: 'VS Code' },
]

export const FILE_ICONS: { value: FileIcons; label: string }[] = [
  { value: 'soft', label: 'Soft' },
  { value: 'material', label: 'Material' },
  { value: 'plain', label: 'Plain' },
]

// Sizes snap to stops, as in macOS and Figma, so text never lands on a blurry half pixel.
export const UI_SCALES = [80, 90, 100, 110, 125, 150]
export const CODE_SIZES = [11, 12, 13, 14, 15, 16, 18]
const nearest = (list: number[], value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value)
    ? list.reduce((best, x) => (Math.abs(x - value) < Math.abs(best - value) ? x : best), list[0]!)
    : fallback
// The next stop up or down from `value`, or the same one at either end.
export const stepStop = (list: number[], value: number, by: -1 | 1) =>
  list[Math.min(list.length - 1, Math.max(0, list.indexOf(nearest(list, value, value)) + by))]!

export const codeFor = (theme: string, dark: boolean) => `${theme}-${dark ? 'dark' : 'light'}`

const theme = shallowRef<ThemeMode>(DEFAULTS.theme)
const themeStyle = shallowRef<ThemeStyle>(DEFAULTS.themeStyle)
const codeTheme = shallowRef(DEFAULTS.codeTheme)
/** Code colours being looked at in the menu, before one is picked. */
const triedCodeTheme = shallowRef('')
const fileIcons = shallowRef<FileIcons>(DEFAULTS.fileIcons)
const tabPlace = shallowRef<TabPlace>(DEFAULTS.tabPlace)
const uiScale = shallowRef(DEFAULTS.uiScale)
const codeSize = shallowRef(DEFAULTS.codeSize)
const systemDark = shallowRef(false)
let started = false

const pick = <T extends string>(value: string | undefined, options: { value: T }[], fallback: T): T =>
  options.find((o) => o.value === value)?.value ?? fallback

function apply(settings: Partial<Settings>) {
  theme.value = settings.theme ?? DEFAULTS.theme
  const style = settings.themeStyle ?? ''
  const wasTheme = WAS_THEME.includes(style)
  themeStyle.value = wasTheme ? 'prsift' : pick(RENAMED[style] ?? settings.themeStyle, THEME_STYLES, DEFAULTS.themeStyle)
  // 'theme' is from that build as well: the code colours that go with the theme.
  codeTheme.value = pick(settings.codeTheme === 'theme' ? style : settings.codeTheme, CODE_THEMES, DEFAULTS.codeTheme)
  fileIcons.value = pick(settings.fileIcons, FILE_ICONS, DEFAULTS.fileIcons)
  tabPlace.value = settings.tabPlace === 'side' ? 'side' : 'top'
  uiScale.value = nearest(UI_SCALES, settings.uiScale, DEFAULTS.uiScale)
  codeSize.value = nearest(CODE_SIZES, settings.codeSize, DEFAULTS.codeSize)
  // The bundled IBM Plex fonts are decoded only for the theme that uses them.
  if (themeStyle.value === 'prsift') installFonts()
}

function start() {
  started = true
  if (typeof matchMedia === 'function') {
    const media = matchMedia('(prefers-color-scheme: dark)')
    systemDark.value = media.matches
    media.addEventListener('change', (e) => (systemDark.value = e.matches))
  }
  getSettings().then(apply, () => {})
  onSettingsChange(apply)
}

export const isDark = (mode: ThemeMode, system: boolean) => (mode === 'system' ? system : mode === 'dark')

export function themeAttrs(style: ThemeStyle, code = '', codePx = DEFAULTS.codeSize) {
  return { 'data-style': style, 'data-code': code || undefined, style: { '--ps-code-size': `${codePx}px` } }
}

export function useAppearance() {
  if (!started) start()
  const dark = computed(() => isDark(theme.value, systemDark.value))
  return {
    theme,
    themeStyle,
    codeTheme,
    fileIcons,
    tabPlace,
    systemDark,
    dark,
    // Bind on every .ps-root so the chosen theme and code colours reach it.
    rootAttrs: computed(() => themeAttrs(themeStyle.value, codeFor(triedCodeTheme.value || codeTheme.value, dark.value), codeSize.value)),
    uiScale,
    codeSize,
    // The interface size scales PR Sift's own panels, not GitHub's page.
    zoomStyle: computed(() => (uiScale.value === 100 ? undefined : { zoom: uiScale.value / 100 })),
    setUiScale: (value: number) => {
      uiScale.value = nearest(UI_SCALES, value, DEFAULTS.uiScale)
      return saveSetting('uiScale', uiScale.value)
    },
    setCodeSize: (value: number) => {
      codeSize.value = nearest(CODE_SIZES, value, DEFAULTS.codeSize)
      return saveSetting('codeSize', codeSize.value)
    },
    setTheme: (value: ThemeMode) => {
      theme.value = value
      return saveSetting('theme', value)
    },
    setThemeStyle: (value: ThemeStyle) => {
      themeStyle.value = value
      if (value === 'prsift') installFonts()
      return saveSetting('themeStyle', value)
    },
    setCodeTheme: (value: string) => {
      codeTheme.value = value
      return saveSetting('codeTheme', value)
    },
    /** Shows code colours without choosing them. An empty name goes back to the chosen ones. */
    tryCodeTheme: (value: string) => (triedCodeTheme.value = value),
    setTabPlace: (value: TabPlace) => {
      tabPlace.value = value
      return saveSetting('tabPlace', value)
    },
    setFileIcons: (value: FileIcons) => {
      fileIcons.value = value
      return saveSetting('fileIcons', value)
    },
  }
}
