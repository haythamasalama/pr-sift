import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, shallowRef } from 'vue'
import { file } from '@pr-sift/core/testing'
import DiffTable from '../../../src/features/diff/DiffTable.vue'
import DiffSearch from '../../../src/features/review/DiffSearch.vue'
import { useDiffSearch } from '../../../src/features/review/useDiffSearch'
import type { DiffMode } from '../../../src/lib/types'
import { notesContext, provideContext } from '../../helpers/context'

const CART = file('app/Cart.php', { patch: '@@ -1,2 +1,2 @@\n class Cart\n-  sum($tax)\n+  total($tax, $tax)' })
const LONG = file('app/Long.php', {
  patch: `@@ -0,0 +1,700 @@\n${Array.from({ length: 700 }, (_, i) => `+line ${i + 1}${i === 650 ? ' <tax>' : ''}`).join('\n')}`,
})
const LOGO = file('public/tax.png', { patch: undefined })

let wrapper: VueWrapper
let search: ReturnType<typeof useDiffSearch>
const shown = shallowRef([CART, LONG, LOGO])

function open(mode: DiffMode = 'unified') {
  shown.value = [CART, LONG, LOGO]
  const Review = defineComponent(() => {
    search = useDiffSearch(shallowRef([CART, LONG, LOGO]), shown)
    return () => [
      h(DiffSearch, { words: search.settled.value, named: search.named.value, hits: search.hits.value, now: search.now.value }),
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
    expect(wrapper.text()).toContain('No results.')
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
