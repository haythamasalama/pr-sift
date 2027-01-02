import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import DiffTable from '../../../src/features/diff/DiffTable.vue'
import type { Note } from '../../../src/lib/types'
import { notesContext, provideContext } from '../../helpers/context'
import { fileContextKey } from '../../../src/features/diff/fileContext'
import { shallowRef } from 'vue'

const patch = '@@ -1,3 +1,3 @@\n ctx\n-old\n+new\n tail'

const mountTable = (mode: 'unified' | 'split', notes: Note[] = [], context = notesContext({}, notes)) => {
  const wrapper = mount(DiffTable, {
    props: { filename: 'a.php', patch, mode },
    global: { provide: provideContext(context, mode) },
    attachTo: document.body,
  })
  return { wrapper, context }
}

describe('DiffTable', () => {
  it.each(['unified', 'split'] as const)('colours the words that changed in a line, in %s', (mode) => {
    const wrapper = mount(DiffTable, {
      props: { filename: 'a.txt', patch: '@@ -1,2 +1,2 @@\n-pay <b>now</b> please\n+pay <b>later</b> please\n same', mode },
      global: { provide: provideContext(notesContext(), mode) },
    })
    expect(wrapper.findAll('[data-word="del"]').map((word) => word.text())).toEqual(['now'])
    expect(wrapper.findAll('[data-word="add"]').map((word) => word.text())).toEqual(['later'])
    expect(wrapper.text()).toContain('pay <b>later</b> please')
  })

  it('hides resolved notes unless asked to show them', async () => {
    const resolved = {
      id: 'r',
      file: 'a.php',
      side: 'new',
      line: 1,
      lineText: '',
      quote: '',
      text: 'done',
      createdAt: 0,
      resolved: true,
    } as Note
    const context = notesContext({}, [resolved])
    const { wrapper } = mountTable('unified', [resolved], context)
    expect(wrapper.text()).not.toContain('done')
    context.showResolved.value = true
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('done')
    expect(wrapper.find('[aria-label="Reopen note"]').exists()).toBe(true)
  })

  it('selects several lines by dragging from the gutter button', async () => {
    const { wrapper, context } = mountTable('unified')
    const buttons = wrapper.findAll('[aria-label="Add a private note"]')
    await buttons[0]!.trigger('mousedown')
    await wrapper.findAll('tbody tr')[3]!.trigger('mouseover')
    document.dispatchEvent(new MouseEvent('mouseup'))
    await vi.waitFor(() => expect(wrapper.find('textarea').exists()).toBe(true))
    expect(wrapper.text()).toContain('Lines 1–2')
    await wrapper.find('textarea').setValue('range note')
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Save note')!
      .trigger('click')
    await vi.waitFor(() => expect(context.add).toHaveBeenCalled())
    expect(context.add).toHaveBeenCalledWith(expect.objectContaining({ side: 'new', startLine: 1, line: 2, text: 'range note' }))
  })

  it('takes what is typed along to another line', async () => {
    const { wrapper, context } = mountTable('unified')
    const plus = () => wrapper.findAll('[aria-label="Add a private note"]')
    await plus()[1]!.trigger('click')
    await wrapper.find('textarea').setValue('half a thought')
    await plus()[2]!.trigger('click')
    expect(wrapper.findAll('textarea')).toHaveLength(1)
    expect(wrapper.find('textarea').element.value).toBe('half a thought')
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Save note')!
      .trigger('click')
    await vi.waitFor(() => expect(context.add).toHaveBeenCalledWith(expect.objectContaining({ side: 'new', text: 'half a thought' })))
    await plus()[1]!.trigger('click')
    expect(wrapper.find('textarea').element.value).toBe('')
  })

  it('renders one row per patch line in unified mode', () => {
    const { wrapper } = mountTable('unified')
    expect(wrapper.findAll('tbody tr')).toHaveLength(5)
    expect(wrapper.find('table.table-fixed').exists()).toBe(false)
  })

  it('renders side-by-side rows in split mode', () => {
    const { wrapper } = mountTable('split')
    expect(wrapper.find('table.table-fixed').exists()).toBe(true)
    expect(wrapper.findAll('tbody tr')).toHaveLength(4)
  })

  it('numbers the lines', () => {
    const { wrapper } = mountTable('unified')
    const cells = wrapper.findAll('tbody tr')[2]!.findAll('td')
    expect(cells[1]!.text()).toBe('2')
    expect(cells[2]!.text()).toBe('')
  })

  it('opens an editor from the gutter button and saves a note against the line', async () => {
    const { wrapper, context } = mountTable('unified')
    await wrapper.findAll('[aria-label="Add a private note"]')[1]!.trigger('click')
    await wrapper.find('textarea').setValue('  Why was this removed?  ')
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Save note')!
      .trigger('click')
    await vi.waitFor(() => expect(context.add).toHaveBeenCalled())
    expect(context.add).toHaveBeenCalledWith({
      file: 'a.php',
      side: 'old',
      line: 2,
      lineText: 'old',
      quote: '',
      text: 'Why was this removed?',
    })
  })

  it('shows existing notes under the line they belong to', () => {
    const note: Note = { id: 'n', file: 'a.php', side: 'new', line: 2, lineText: 'new', quote: '', text: 'Looks risky', createdAt: 0 }
    const { wrapper } = mountTable('unified', [note])
    expect(wrapper.text()).toContain('Looks risky')
  })

  it('ignores notes that belong to other files', () => {
    const note: Note = { id: 'n', file: 'other.php', side: 'new', line: 2, lineText: '', quote: '', text: 'Not here', createdAt: 0 }
    expect(mountTable('unified', [note]).wrapper.text()).not.toContain('Not here')
  })

  it('collapses very long patches behind a show-all button', async () => {
    const long = '@@ -1,600 +1,600 @@\n' + Array.from({ length: 600 }, (_, i) => `+line ${i}`).join('\n')
    const wrapper = mount(DiffTable, {
      props: { filename: 'a.txt', patch: long, mode: 'unified' },
      global: { provide: provideContext(notesContext()) },
    })
    expect(wrapper.findAll('tbody tr')).toHaveLength(500)
    await wrapper
      .findAll('button')
      .find((b) => b.text().startsWith('Show all'))!
      .trigger('click')
    expect(wrapper.findAll('tbody tr')).toHaveLength(601)
  })

  it('shows a note on an unchanged line once in split view', () => {
    const note: Note = { id: 'n1', file: 'a.php', side: 'new', line: 1, lineText: 'ctx', quote: '', text: 'only once', createdAt: 0 }
    const { wrapper } = mountTable('split', [note])
    expect(wrapper.text().split('only once')).toHaveLength(2)
  })

  it('loads the file and shows hidden lines around a hunk', async () => {
    const loadLines = vi.fn(async () => Array.from({ length: 40 }, (_, i) => `line ${i + 1}`))
    const wrapper = mount(DiffTable, {
      props: { filename: 'a.php', patch: '@@ -10,2 +10,2 @@\n line 10\n-old\n+line 11', mode: 'unified', expandable: true },
      global: {
        provide: {
          ...provideContext(notesContext()),
          [fileContextKey as symbol]: { canExpand: shallowRef(true), loadLines, githubUrl: async () => '' },
        },
      },
    })
    expect(wrapper.text()).not.toContain('line 9')
    await wrapper.find('[aria-label="Show 9 hidden lines"]').trigger('click')
    await vi.waitFor(() => expect(wrapper.text()).toContain('line 9'))
    expect(loadLines).toHaveBeenCalledWith('a.php')
    expect(wrapper.text()).toContain('line 1')
    await wrapper.find('[aria-label="Show more lines below"]').trigger('click')
    await vi.waitFor(() => expect(wrapper.text()).toContain('line 31'))
    expect(wrapper.text()).not.toContain('line 32')
  })

  it('shows GitHub comment threads under their line, in both views', async () => {
    const threads = new Map([
      [
        'a.php',
        [
          {
            id: 9,
            path: 'a.php',
            side: 'new' as const,
            line: 2,
            comments: [{ id: 9, author: 'sam', bodyHtml: '<p>Why the rename?</p>', createdAt: '2026-11-01T00:00:00Z', url: 'u' }],
          },
        ],
      ],
    ])
    for (const mode of ['unified', 'split'] as const) {
      const wrapper = mount(DiffTable, {
        props: { filename: 'a.php', patch, mode },
        global: {
          provide: {
            ...provideContext(notesContext(), mode),
            [fileContextKey as symbol]: {
              canExpand: shallowRef(false),
              loadLines: async () => [],
              githubUrl: async () => '',
              threads: shallowRef(threads),
            },
          },
        },
      })
      const thread = wrapper.get('[data-thread="9"]')
      expect(thread.text()).toContain('Why the rename?')
      expect(thread.text()).toContain('Line 2')
      const row = thread.element.closest('tr')!.previousElementSibling!
      expect(row.textContent).toContain('new')
    }
  })
})
