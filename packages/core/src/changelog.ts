export interface ChangelogItem {
  /** The part of PR Sift it touches, such as Filters. */
  area: string
  /** The first sentence, which says what changed. */
  title: string
  /** The rest of it, for whoever wants to know more. */
  text: string
}

export interface ChangelogGroup {
  /** Added, Changed, Fixed or Security. */
  kind: string
  items: ChangelogItem[]
}

export interface ChangelogRelease {
  /** `Unreleased` until a release gives it a number. */
  version: string
  /** YYYY-MM-DD, or empty. */
  date: string
  groups: ChangelogGroup[]
}

const plain = (text: string) => text.replaceAll('**', '').replaceAll('`', '')

// A sentence ends at a full stop before a capital, so `cart.ts`, `1.10` and "e.g. this" stay whole.
const FIRST_SENTENCE = /^(.+?[.!?])\s+(?=["“A-Z].+)/

function toItem(area: string, raw: string): ChangelogItem {
  const text = plain(raw)
  const title = FIRST_SENTENCE.exec(text)?.[1] ?? text
  return { area, title, text: text.slice(title.length).trim() }
}

/** Reads CHANGELOG.md. Releases without a single entry are left out. */
export function parseChangelog(markdown: string): ChangelogRelease[] {
  const releases: { version: string; date: string; groups: { kind: string; items: { area: string; raw: string }[] }[] }[] = []
  for (const line of markdown.split(/\r?\n/)) {
    const release = releases.at(-1)
    const group = release?.groups.at(-1)
    const version = /^## (\S+)(?: - (\S+))?\s*$/.exec(line)
    const kind = /^### (.+)$/.exec(line)
    const item = /^- (\w+(?: \(\w+\))?): (.+)$/.exec(line)
    if (version) releases.push({ version: version[1]!, date: version[2] ?? '', groups: [] })
    else if (kind) release?.groups.push({ kind: kind[1]!.trim(), items: [] })
    else if (item) group?.items.push({ area: item[1]!, raw: item[2]! })
    else if (/^ {2,}\S/.test(line) && group?.items.length) group.items.at(-1)!.raw += ` ${line.trim()}`
  }
  return releases
    .map(({ groups, ...release }) => ({
      ...release,
      groups: groups
        .filter((group) => group.items.length)
        .map(({ kind, items }) => ({ kind, items: items.map(({ area, raw }) => toItem(area, raw)) })),
    }))
    .filter((release) => release.groups.length)
}
