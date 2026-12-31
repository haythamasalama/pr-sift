import { enableAutoUnmount, mount } from '@vue/test-utils'
import { shallowRef } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import NotesDialog from '../../../src/features/notes/NotesDialog.vue'
import { portalTargetKey } from '../../../src/lib/portal'
import type { Note } from '../../../src/lib/types'
import { PR, file } from '@pr-sift/core/testing'
import { installChrome } from '../../helpers/chrome'

const note: Note = { id: 'n1', file: 'a.php', side: 'new', line: 3, lineText: '', quote: '', text: 'old text', createdAt: 0 }

enableAutoUnmount(afterEach)

function mountNotes(notes: Note[]) {
  installChrome()
  const target = document.createElement('div')
  document.body.replaceChildren(target)
  const wrapper = mount(NotesDialog, {
    props: { pr: PR, title: 'T', notes, files: [] },
    global: { provide: { [portalTargetKey as symbol]: shallowRef(target) } },
    attachTo: document.body,
  })
  const buttons = () => [...document.querySelectorAll('button')]
  return {
    wrapper,
    buttons,
    tab: (name: string) => buttons().find((b) => b.dataset.slot === 'toggle-group-item' && b.textContent?.trim().startsWith(name))!,
    button: (name: string) => buttons().find((b) => b.textContent?.trim() === name),
    texts: () => [...document.querySelectorAll('article p')].map((p) => p.textContent),
  }
}

describe('NotesDialog', () => {
  it('edits a note text in place', async () => {
    installChrome()
    const target = document.createElement('div')
    document.body.appendChild(target)
    const wrapper = mount(NotesDialog, {
      props: { pr: PR, title: 'T', notes: [note], files: [] },
      global: { provide: { [portalTargetKey as symbol]: shallowRef(target) } },
      attachTo: document.body,
    })
    await vi.waitFor(() => expect(document.querySelector('[aria-label="Edit note"]')).not.toBeNull())
    document.querySelector<HTMLElement>('[aria-label="Edit note"]')!.click()
    await wrapper.vm.$nextTick()
    const area = document.querySelector<HTMLTextAreaElement>('textarea')!
    area.value = 'new text'
    area.dispatchEvent(new Event('input'))
    await wrapper.vm.$nextTick()
    ;[...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Save note')!.click()
    expect(wrapper.emitted('update')).toEqual([['n1', { text: 'new text' }]])
  })

  it('keeps open and resolved notes apart, and all of them in the last tab', async () => {
    const { wrapper, tab, texts } = mountNotes([
      { ...note, id: 'a', text: 'one' },
      { ...note, id: 'b', text: 'two', line: 9 },
      { ...note, id: 'c', text: 'done', resolved: true },
    ])
    await vi.waitFor(() => expect(texts()).toEqual(['one', 'two']))
    expect(tab('Open').textContent?.replace(/\s+/g, ' ').trim()).toBe('Open 2')
    tab('Resolved').click()
    await vi.waitFor(() => expect(texts()).toEqual(['done']))
    tab('All').click()
    await vi.waitFor(() => expect(texts()).toHaveLength(3))
    // Resolved while looking at the open ones, it leaves them and the keyboard goes on to the next.
    tab('Open').click()
    await vi.waitFor(() => expect(texts()).toEqual(['one', 'two']))
    document.querySelector<HTMLElement>('[aria-label="Mark note as resolved"]')!.click()
    expect(wrapper.emitted('update')).toEqual([['a', { resolved: true }]])
  })

  it('deletes only what the tab shows, and says so before it does', async () => {
    const { wrapper, tab, button } = mountNotes([note, { ...note, id: 'n2', resolved: true }, { ...note, id: 'n3', resolved: true }])
    await vi.waitFor(() => expect(tab('Resolved')).toBeTruthy())
    tab('Resolved').click()
    await vi.waitFor(() => expect(button('Delete')?.getAttribute('aria-label')).toBe('Delete 2 resolved notes'))
    button('Delete')!.click()
    await vi.waitFor(() => expect(button('Delete 2 resolved notes?')).toBeTruthy())
    button('Delete 2 resolved notes?')!.click()
    expect(wrapper.emitted('remove')).toEqual([['n2'], ['n3']])
    expect(wrapper.emitted('clear')).toBeUndefined()
  })

  it('turns resolved notes on in the diff from the switch', async () => {
    installChrome()
    const target = document.createElement('div')
    document.body.appendChild(target)
    const wrapper = mount(NotesDialog, {
      props: { pr: PR, title: 'T', notes: [{ ...note, resolved: true }], files: [], showResolved: false },
      global: { provide: { [portalTargetKey as symbol]: shallowRef(target) } },
      attachTo: document.body,
    })
    await vi.waitFor(() => expect(document.querySelector('#show-resolved')).not.toBeNull())
    document.querySelector<HTMLElement>('#show-resolved')!.click()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:showResolved')).toEqual([[true]])
  })

  it('shows the noted code in color, and the line when nothing was quoted', async () => {
    installChrome()
    const target = document.createElement('div')
    document.body.appendChild(target)
    const quoted = { ...note, id: 'n2', quote: "can('billing')" }
    const lineOnly = { ...note, lineText: '$total = 0;' }
    mount(NotesDialog, {
      props: { pr: PR, title: 'T', notes: [lineOnly, quoted], files: [] },
      global: { provide: { [portalTargetKey as symbol]: shallowRef(target) } },
      attachTo: document.body,
    })
    await vi.waitFor(() => expect(document.querySelectorAll('code').length).toBe(2))
    // highlight.js loads on first use, so the colours come a moment after the text.
    await vi.waitFor(() => {
      const codes = [...document.querySelectorAll('code')].map((c) => c.innerHTML)
      expect(codes.some((html) => html.includes('hljs-string'))).toBe(true)
      expect(codes.some((html) => html.includes('hljs-variable'))).toBe(true)
    })
  })

  it('shows every line of a range note, not only the last one', async () => {
    installChrome()
    const target = document.createElement('div')
    document.body.appendChild(target)
    const patch = '@@ -1,3 +1,4 @@\n function a() {\n+  return b()\n+    + c()\n }'
    mount(NotesDialog, {
      props: { pr: PR, title: 'T', notes: [{ ...note, startLine: 1, line: 4, lineText: '}' }], files: [file('a.php', { patch })] },
      global: { provide: { [portalTargetKey as symbol]: shallowRef(target) } },
      attachTo: document.body,
    })
    await vi.waitFor(() => expect(document.querySelector('code')?.textContent).toBe('function a() {\n  return b()\n    + c()\n}'))
  })

  it('offers the switch for resolved notes only where they are', async () => {
    const { tab } = mountNotes([note, { ...note, id: 'n2', resolved: true }])
    await vi.waitFor(() => expect(tab('Open')).toBeTruthy())
    expect(document.querySelector('#show-resolved')).toBeNull()
    tab('Resolved').click()
    await vi.waitFor(() => expect(document.querySelector('#show-resolved')).not.toBeNull())
  })

  it('copies the open notes as one prompt, for whichever AI', async () => {
    const { buttons } = mountNotes([note, { ...note, id: 'n2', text: 'done already', resolved: true }])
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    const copy = await vi.waitUntil(() => buttons().find((b) => b.textContent?.includes('Copy prompt')))
    copy!.click()
    await vi.waitFor(() => expect(writeText).toHaveBeenCalledOnce())
    expect(writeText.mock.calls[0]![0]).toContain('old text')
    expect(writeText.mock.calls[0]![0]).not.toContain('done already')
  })
})
