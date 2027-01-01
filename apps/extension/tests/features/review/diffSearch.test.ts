import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, shallowRef } from 'vue'
import { file } from '@pr-sift/core/testing'
import DiffTable from '../../../src/features/diff/DiffTable.vue'
import DiffSearch from '../../../src/features/review/DiffSearch.vue'
import { useDiffSearch } from '../../../src/features/review/useDiffSearch'
import type { DiffMode, PrFile } from '../../../src/lib/types'
import { notesContext, provideContext } from '../../helpers/context'

const CART = file('app/Cart.php', { patch: '@@ -1,2 +1,2 @@\n class Cart\n-  sum($tax)\n+  total($tax, $tax)' })
const LONG = file('app/Long.php', {
  patch: `@@ -0,0 +1,700 @@\n${Array.from({ length: 700 }, (_, i) => `+line ${i + 1}${i === 650 ? ' <tax>' : ''}`).join('\n')}`,
})
const LOGO = file('public/tax.png', { patch: undefined, unread: true })
const LOCK = file('composer.lock', { patch: '@@ -1 +1 @@\n-old\n+hidden tax' })
const HUGE = file('data/prices.json', { patch: undefined, additions: 90_000, unread: true })

let wrapper: VueWrapper
let search: ReturnType<typeof useDiffSearch>
const all = shallowRef([CART, LONG, LOGO])
const kept = shallowRef([CART, LONG, LOGO])
const shown = shallowRef([CART, LONG, LOGO])

function open(mode: DiffMode = 'unified', more: PrFile[] = []) {
  shown.value = kept.value = [CART, LONG, LOGO]
  all.value = [...kept.value, ...more]
  const Review = defineComponent(() => {
    search = useDiffSearch(all, kept, shown)
    return () => [
      h(DiffSearch, {
        words: search.settled.value,
        named: search.named.value,
        hits: search.hits.value,
        hiddenHits: search.hiddenHits.value,
        unread: search.unread.value,
        now: search.now.value,
      }),
      ...shown.value.filter((f) => f.patch).map((f) => h(DiffTable, { key: f.filename, filename: f.filename, patch: f.patch!, mode })),
    ]
  })
  wrapper = mount(Review, { global: { provide: provideContext(notesContext(), mode) }, attachTo: document.body })
}
const type = async (words: string) => {
  search.words.value = words
  await vi.waitFor(() => expect(search.settled.value).toBe(words))
  await flushPromises()
}
const at = () => `${search.at.value + 1} of ${search.found.value.length}`
const now = () => wrapper.findAll('table mark[data-now]').map((m) => m.element.closest('td')!.textContent)
const TOP = { path: '', row: 0, col: 0 }

describe('searching the changes of a review', () => {
  afterEach(() => wrapper.unmount())

  it('finds names and the lines of every file, each line once', async () => {
    open()
    await type('tax')
    expect(wrapper.findAll('[data-name]').map((b) => b.attributes('title'))).toEqual(['public/tax.png'])
    const changes = wrapper.get('[aria-label="In the changes"]')
    expect(changes.get('h2').text()).toMatch(/4\s*in 2 files/)
    expect(changes.findAll('button')).toHaveLength(2 + 3)
  })

  it('asks for a second letter before it looks inside files, and says when nothing is there', async () => {
    open()
    await type('t')
    expect(wrapper.text()).toContain('Type one more letter')
    await type('nowhere')
    expect(wrapper.text()).toContain('No results in the changed lines.')
  })

  it('finds words in files that the filters hide, apart from the rest', async () => {
    open('unified', [LOCK])
    await type('hidden tax')
    expect(wrapper.get('[aria-label="In the changes"]').text()).toContain('No results')
    const hidden = wrapper.get('[aria-label="In files your filters hide"]')
    expect(hidden.text()).toContain('composer.lock')
    await hidden.findAll('button')[1]!.trigger('click')
    expect(wrapper.getComponent(DiffSearch).emitted('openHit')![0]).toMatchObject([{ path: 'composer.lock', line: 1 }])
  })

  it('says which files it could not look in, and not for pictures', async () => {
    open()
    await type('nowhere')
    expect(wrapper.find('[data-unread]').exists()).toBe(false)
    all.value = [...all.value, HUGE]
    await flushPromises()
    const unread = wrapper.get('[data-unread]')
    expect(unread.text()).toBe('1 file could not be searched')
    await unread.get('button').trigger('click')
    expect(unread.text()).toContain('prices.json')
  })

  it('shows every file in the end, however many there are', async () => {
    const many = Array.from({ length: 450 }, (_, i) => file(`src/tax${i}.ts`, { patch: '@@ -0,0 +1 @@\n+tax' }))
    open()
    all.value = kept.value = many
    await type('tax')
    const changes = wrapper.get('[aria-label="In the changes"]')
    expect(changes.get('h2').text()).toMatch(/450\s*in 450 files/)
    for (const left of ['250 more files', '50 more files']) {
      const more = changes.findAll('button').at(-1)!
      expect(more.text()).toBe(left)
      await more.trigger('click')
    }
    expect(changes.findAll('button')).toHaveLength(450 * 2)
    const names = wrapper.get('[aria-label="Files"]')
    for (let i = 0; i < 3; i++) await names.findAll('button').at(-1)!.trigger('click')
    expect(names.findAll('[data-name]')).toHaveLength(450)
  })

  it('tells the bar about words in files that are not on the page', async () => {
    open('unified', [LOCK])
    shown.value = [LONG]
    search.start('tax', TOP)
    expect([search.found.value.length, search.elsewhere.value]).toEqual([1, 3 + 1])
  })

  it('opens the line that was pressed', async () => {
    open()
    await type('sum')
    await wrapper.findAll('[aria-label="In the changes"] button')[1]!.trigger('click')
    expect(wrapper.getComponent(DiffSearch).emitted('openHit')![0]).toMatchObject([{ path: 'app/Cart.php', side: 'old', line: 2 }])
  })

  it.each(['unified', 'split'] as const)('marks what was found and walks from file to file in a %s diff', async (mode) => {
    open(mode)
    search.start('tax', TOP)
    await flushPromises()
    expect(at()).toBe('1 of 4')
    expect(wrapper.findAll('table mark')).toHaveLength(3)
    expect(now()).toHaveLength(1)
    // Without it the browser paints them all in one yellow.
    expect(wrapper.findAll('table').every((t) => t.classes().some((c) => c.includes('mark[data-now]')))).toBe(true)
    for (let i = 0; i < 3; i++) search.step(1)
    await flushPromises()
    // Below the first 500 lines, which is all a long file shows before.
    expect(at()).toBe('4 of 4')
    expect(now()[0]).toContain('line 651 <tax>')
    search.step(1)
    expect(at()).toBe('1 of 4')
    search.step(-1)
    expect(at()).toBe('4 of 4')
    search.stop()
    await flushPromises()
    expect(wrapper.findAll('table mark')).toHaveLength(0)
  })

  it('goes on from the same place when its file leaves the page', async () => {
    open()
    search.start('tax', TOP)
    shown.value = [LONG]
    search.step(1)
    await flushPromises()
    expect(at()).toBe('1 of 1')
    expect(search.now.value).toMatchObject({ path: 'app/Long.php', line: 651 })
  })
})
